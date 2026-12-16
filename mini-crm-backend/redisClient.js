const { createClient } = require('redis');
const { redisUrl } = require('./lib/config');

const STREAMS = {
  customer: 'customer_stream',
  order: 'order_stream',
};

// RESP2 keeps compatibility with older Redis servers (node-redis v6 defaults to RESP3).
const redisClient = createClient({ url: redisUrl, RESP: 2 });
redisClient.on('error', (err) => console.error('Redis error:', err.message));

let connecting = null;
function connectRedis() {
  if (redisClient.isOpen) return Promise.resolve(redisClient);
  if (!connecting) {
    connecting = redisClient.connect().then(() => {
      console.log('Redis connected');
      return redisClient;
    }).catch((err) => {
      connecting = null;
      throw err;
    });
  }
  return connecting;
}

module.exports = { redisClient, connectRedis, STREAMS };
