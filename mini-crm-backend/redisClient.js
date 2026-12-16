const { createClient } = require('redis');
const { redisUrl } = require('./lib/config');

const STREAMS = {
  customer: 'customer_stream',
  order: 'order_stream',
};

// Wait 0.5 s, 1 s, 1.5 s ... between reconnect attempts, capped at 30 s, and keep trying forever.
const reconnectStrategy = (retries) => Math.min((retries + 1) * 500, 30_000);

/**
 * Log a Redis error the first time it appears and then at most once a minute,
 * so a Redis outage doesn't flood the logs.
 */
function makeErrorLogger(prefix) {
  let last = '';
  let lastAt = 0;
  let suppressed = 0;
  return (err) => {
    const message = err?.message || String(err);
    const now = Date.now();
    if (message === last && now - lastAt < 60_000) {
      suppressed += 1;
      return;
    }
    const extra = suppressed ? ` (${suppressed} repeats hidden)` : '';
    console.error(`${prefix}Redis error: ${message}${extra}`);
    last = message;
    lastAt = now;
    suppressed = 0;
  };
}

// RESP2 keeps compatibility with older Redis servers (node-redis v6 defaults to RESP3).
// disableOfflineQueue: while Redis is down, commands fail at once instead of hanging
// until it comes back.
const redisClient = createClient({
  url: redisUrl,
  RESP: 2,
  disableOfflineQueue: true,
  socket: { reconnectStrategy },
});
redisClient.on('error', makeErrorLogger(''));
redisClient.on('ready', () => console.log('Redis connected'));

let connecting = null;

/**
 * Start connecting. The client keeps retrying in the background, so the
 * returned promise only settles once Redis is reachable: don't await it
 * on startup.
 */
function connectRedis() {
  if (redisClient.isOpen) return Promise.resolve(redisClient);
  if (!connecting) {
    connecting = redisClient.connect().then(() => redisClient).catch((err) => {
      connecting = null;
      throw err;
    });
  }
  return connecting;
}

/** Express middleware: answer 503 when a route needs Redis and it isn't connected. */
function requireRedis(req, res, next) {
  if (redisClient.isReady) return next();
  res.set('Retry-After', '30');
  return res.status(503).json({ error: 'The queue is temporarily unavailable. Please try again shortly.' });
}

module.exports = { redisClient, connectRedis, requireRedis, makeErrorLogger, reconnectStrategy, STREAMS };
