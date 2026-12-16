const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const mongoose = require('mongoose');
const config = require('./lib/config');
const { connectMongo } = require('./lib/db');
const { redisClient, connectRedis, requireRedis, STREAMS } = require('./redisClient');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1); // Render / Vercel sit behind a proxy

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, health checks) and known front ends.
      if (!origin || config.corsOrigins.includes(origin) || config.corsOriginPattern.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '100kb' }));

// Health check (public, no data).
app.get('/api/health', async (req, res) => {
  const mongo = mongoose.connection.readyState === 1;
  let redis = false;
  try { redis = redisClient.isReady && (await redisClient.ping()) === 'PONG'; } catch { /* down */ }
  res.status(mongo && redis ? 200 : 503).json({ status: mongo && redis ? 'ok' : 'degraded', mongo, redis });
});

// Auth endpoints (sign-in is public; /auth/user-jwt checks the token itself).
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: 'draft-8', legacyHeaders: false });
app.use('/auth', authLimiter, require('./routes/auth'));

// Everything below needs a valid JWT.
app.use('/api', requireAuth);

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.auth?.userId || ipKeyGenerator(req.ip),
  message: { error: 'Too many AI requests. Please wait a minute and try again.' },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

app.use('/api/customers', require('./routes/customer'));
app.use('/api/orders', require('./routes/order'));
app.use('/api/segments', require('./routes/segment'));
app.use('/api/campaigns', require('./routes/campaign'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/generate-rules', aiLimiter);
app.use('/api/generate-messages', aiLimiter);
app.use('/api', require('./routes/api'));

// Queue depth for debugging (authenticated, read-only).
app.get('/api/debug/streams', requireRedis, async (req, res) => {
  res.json({
    customer_stream: await redisClient.xLen(STREAMS.customer),
    order_stream: await redisClient.xLen(STREAMS.order),
  });
});

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

// Express 5 forwards async errors here.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && config.isProduction ? 'Something went wrong.' : err.message });
});

async function start() {
  // MongoDB holds all the data, so the API waits for it. Redis only queues new
  // writes: connect in the background so a Redis outage leaves the API up
  // (reads keep working, queued writes answer 503, /api/health says "degraded").
  connectRedis().catch((err) => console.error('Redis connect failed:', err.message));
  await connectMongo();
  return new Promise((resolve) => {
    const server = app.listen(config.port, () => {
      console.log(`API listening on http://localhost:${config.port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start API:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
