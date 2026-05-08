const { Worker } = require("bullmq");
const mongoose = require("mongoose");
const env = require("../config/env");
const { connection } = require("../config/queue");
const logger = require("../config/logger");
const { processPaymentJob, markAsFailedAfterRetries } = require("../services/paymentProcessingService");

async function startWorker() {
  await mongoose.connect(env.mongoUri);
  logger.info({ mongoUri: env.mongoUri }, "Worker connected to MongoDB");

  const worker = new Worker(
    env.queueName,
    async (job) => processPaymentJob(job.data.paymentId),
    { connection, concurrency: 5 }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, paymentId: job.data.paymentId }, "Payment job completed");
  });

  worker.on("failed", async (job, error) => {
    const attemptsMade = job?.attemptsMade || 0;
    const maxAttempts = job?.opts?.attempts || env.paymentMaxRetries;
    logger.error(
      { jobId: job?.id, paymentId: job?.data?.paymentId, attemptsMade, maxAttempts, error: error.message },
      "Payment job failed"
    );

    if (job && attemptsMade >= maxAttempts) {
      await markAsFailedAfterRetries(job.data.paymentId, error.message);
    }
  });

  logger.info("Payment worker started");
}

startWorker().catch((error) => {
  logger.error({ error: error.message }, "Failed to start worker");
  process.exit(1);
});
