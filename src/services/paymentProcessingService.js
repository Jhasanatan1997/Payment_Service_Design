const paymentRepository = require("../repositories/paymentRepository");
const { simulateGatewayPayment } = require("../utils/gatewaySimulator");
const logger = require("../config/logger");

async function processPaymentJob(paymentId) {
  const claimed = await paymentRepository.transitionStatusIfCurrent(
    paymentId,
    "PENDING",
    "PROCESSING"
  );

  // Atomic claim ensures only one worker handles a payment at a time.
  if (!claimed) {
    logger.info({ paymentId }, "Payment already claimed or completed");
    return { skipped: true };
  }

  await paymentRepository.incrementAttempts(paymentId);
  logger.info({ paymentId }, "Payment moved to PROCESSING");

  try {
    const gatewayResult = await simulateGatewayPayment();
    if (gatewayResult.outcome === "success") {
      const updated = await paymentRepository.markSuccess(paymentId, gatewayResult.gatewayReference);
      logger.info({ paymentId, gatewayReference: gatewayResult.gatewayReference }, "Payment succeeded");
      return { status: updated?.status || "SUCCESS" };
    }

    await paymentRepository.markFailed(paymentId, gatewayResult.reason || "Payment failed");
    logger.warn({ paymentId, reason: gatewayResult.reason }, "Payment failed from gateway");
    return { status: "FAILED" };
  } catch (error) {
    // Revert to PENDING and throw so BullMQ retries with exponential backoff.
    await paymentRepository.transitionStatusIfCurrent(paymentId, "PROCESSING", "PENDING");
    logger.error({ paymentId, error: error.message }, "Gateway timeout/error, scheduling retry");
    throw error;
  }
}

async function markAsFailedAfterRetries(paymentId, reason) {
  await paymentRepository.markFailed(paymentId, reason || "Max retries exceeded");
  logger.error({ paymentId, reason }, "Payment marked FAILED after retries");
}

module.exports = {
  processPaymentJob,
  markAsFailedAfterRetries
};
