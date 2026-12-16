const mongoose = require('mongoose');
const { mongoUri } = require('./config');

let connecting = null;

/** Connect once per process; safe to call from both the API and the consumer. */
function connectMongo() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (!connecting) {
    connecting = mongoose.connect(mongoUri).then(() => {
      console.log('MongoDB connected');
      return mongoose.connection;
    }).catch((err) => {
      connecting = null;
      throw err;
    });
  }
  return connecting;
}

module.exports = { connectMongo };
