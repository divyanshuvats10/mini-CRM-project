// Runs the API and the Redis stream consumer in one process (used on Render).
// For separate processes, use `npm run start:pm2` (see ecosystem.config.js).
const { start } = require('./app');
const { startConsumer } = require('./services/unifiedConsumer');

start()
  .then(() => startConsumer())
  .catch((err) => {
    console.error('Startup failed:', err);
    process.exit(1);
  });
