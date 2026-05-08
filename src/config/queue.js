const { Queue } = require("bullmq");
const IORedis = require("ioredis");
const env = require("./env");

const connection = new IORedis({
  host: env.redisHost,
  port: env.redisPort,
  password: env.redisPassword,
  maxRetriesPerRequest: null
});

const paymentQueue = new Queue(env.queueName, {
  connection,
  defaultJobOptions: {
    attempts: env.paymentMaxRetries,
    backoff: {
      type: "exponential",
      delay: 1000
    },
    removeOnComplete: 1000,
    removeOnFail: 1000
  }
});

module.exports = {
  connection,
  paymentQueue
};
