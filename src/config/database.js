const mongoose = require("mongoose");
const env = require("./env");
const logger = require("./logger");

async function connectDatabase() {
  await mongoose.connect(env.mongoUri);
  logger.info({ mongoUri: env.mongoUri }, "MongoDB connected");
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase
};
