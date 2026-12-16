// Reads customer and order events from Redis Streams and writes them to MongoDB.
// - Uses its own Redis connection, so its blocking XREAD never delays API writes.
// - Messages are deleted after they are handled, so a restart re-reads only
//   what is still pending (reading from 0 is safe).
// - A message that keeps failing is moved to a "<stream>_dead" stream after
//   MAX_ATTEMPTS so it can't block the queue forever.
const { redisClient, makeErrorLogger, STREAMS } = require('../redisClient');
const { connectMongo } = require('../lib/db');
const Customer = require('../models/customer');
const Order = require('../models/order');

const MAX_ATTEMPTS = 5;
const attempts = new Map();
let stopping = false;

async function processCustomer(f) {
  const email = String(f.email || '').toLowerCase().trim();
  if (!email || !f.name) throw new Error('Customer message is missing name or email');
  const lastActive = f.lastActive ? new Date(f.lastActive) : new Date();
  try {
    await Customer.create({
      name: f.name,
      email,
      totalSpend: Number(f.totalSpend) || 0,
      lastActive: Number.isNaN(lastActive.getTime()) ? new Date() : lastActive,
      visits: parseInt(f.visits, 10) || 0,
    });
    return 'created';
  } catch (err) {
    if (err.code === 11000) return 'duplicate';
    throw err;
  }
}

async function processOrder(f) {
  const customerEmail = String(f.customerEmail || '').toLowerCase().trim();
  const amount = Number(f.amount);
  if (!customerEmail || !(amount > 0)) throw new Error('Order message is missing email or amount');
  let date = f.date ? new Date(f.date) : new Date();
  if (Number.isNaN(date.getTime())) date = new Date();
  let items = [];
  try { items = JSON.parse(f.items || '[]'); } catch { items = []; }
  items = (Array.isArray(items) ? items : []).map((i) => (typeof i === 'string' ? i : i?.name)).filter(Boolean);

  await Order.create({ customerEmail, amount, date, items });
  // Keep the customer's running totals in step with their orders.
  await Customer.updateOne(
    { email: customerEmail },
    { $inc: { totalSpend: amount, visits: 1 }, $max: { lastActive: date } }
  );
  return 'created';
}

const handlers = {
  [STREAMS.customer]: processCustomer,
  [STREAMS.order]: processOrder,
};

async function handle(client, stream, message) {
  try {
    const result = await handlers[stream](message.message);
    await client.xDel(stream, message.id);
    attempts.delete(message.id);
    console.log(`[consumer] ${stream} ${message.id}: ${result}`);
    return true;
  } catch (err) {
    const n = (attempts.get(message.id) || 0) + 1;
    attempts.set(message.id, n);
    console.error(`[consumer] ${stream} ${message.id} failed (attempt ${n}/${MAX_ATTEMPTS}): ${err.message}`);
    if (n >= MAX_ATTEMPTS) {
      await client.xAdd(`${stream}_dead`, '*', { ...message.message, error: err.message.slice(0, 500), originalId: message.id });
      await client.xDel(stream, message.id);
      attempts.delete(message.id);
      console.error(`[consumer] moved ${message.id} to ${stream}_dead`);
    }
    return false;
  }
}

async function startConsumer() {
  await connectMongo();
  const client = redisClient.duplicate();
  client.on('error', makeErrorLogger('[consumer] '));
  client.on('ready', () => console.log('[consumer] listening on', Object.keys(handlers).join(', ')));
  // Don't wait for Redis: the client reconnects in the background and the
  // loop below idles until it is ready.
  client.connect().catch((err) => console.error('[consumer] Redis connect failed:', err.message));

  (async function loop() {
    while (!stopping) {
      if (!client.isReady) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      try {
        // Always read from the start: handled messages are deleted, so only
        // pending ones (including retries) come back.
        const response = await client.xRead(
          Object.keys(handlers).map((key) => ({ key, id: '0-0' })),
          { BLOCK: 5000, COUNT: 20 }
        );
        if (!response || !response.length) {
          // XREAD from 0 returns immediately when the stream is empty but
          // exists; pause briefly so we don't spin.
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        let hadFailure = false;
        for (const { name, messages } of response) {
          for (const message of messages) {
            if (!(await handle(client, name, message))) hadFailure = true;
          }
        }
        // Back off before retrying failed messages.
        if (hadFailure) await new Promise((r) => setTimeout(r, 2000));
      } catch (err) {
        console.error('[consumer] stream read error:', err.message);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
    await client.quit().catch(() => {});
  })();

  return client;
}

if (require.main === module) {
  startConsumer().catch((err) => {
    console.error('[consumer] failed to start:', err);
    process.exit(1);
  });
  process.on('SIGTERM', () => { stopping = true; });
  process.on('SIGINT', () => { stopping = true; });
}

module.exports = { startConsumer, processCustomer, processOrder };
