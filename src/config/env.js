const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/payment_processing",
  redisHost: process.env.REDIS_HOST || "127.0.0.1",
  redisPort: Number(process.env.REDIS_PORT || 6379),
  redisPassword: process.env.REDIS_PASSWORD || undefined,
  queueName: process.env.QUEUE_NAME || "payment-processing-queue",
  logLevel: process.env.LOG_LEVEL || "info",
  paymentMaxRetries: Number(process.env.PAYMENT_MAX_RETRIES || 3)
};
