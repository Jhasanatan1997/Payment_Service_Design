const { paymentQueue } = require("../config/queue");
const paymentRepository = require("../repositories/paymentRepository");
const { NotFoundError, ValidationError } = require("../utils/errors");
const logger = require("../config/logger");

async function createPayment({ amount, idempotencyKey }) {
  if (!amount || Number(amount) <= 0) {
    throw new ValidationError("Amount must be greater than 0");
  }
  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required");
  }

  const existing = await paymentRepository.findByIdempotencyKey(idempotencyKey);
  if (existing) {
    return { payment: existing, isDuplicate: true };
  }

  let payment;
  try {
    payment = await paymentRepository.createPayment({ amount: Number(amount), idempotencyKey });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicate = await paymentRepository.findByIdempotencyKey(idempotencyKey);
      if (duplicate) {
        return { payment: duplicate, isDuplicate: true };
      }
    }
    throw error;
  }

  try {
    await paymentQueue.add(
      "process-payment",
      { paymentId: payment._id.toString() },
      { jobId: payment._id.toString() }
    );
  } catch (error) {
    // Compensate DB write if queueing fails to avoid orphaned PENDING records.
    await paymentRepository.deletePendingPayment(payment._id);
    throw error;
  }

  logger.info({ paymentId: payment._id.toString(), amount }, "Payment created and queued");

  return { payment, isDuplicate: false };
}

async function getPaymentById(paymentId) {
  const payment = await paymentRepository.findById(paymentId);
  if (!payment) {
    throw new NotFoundError("Payment not found");
  }
  return payment;
}

module.exports = {
  createPayment,
  getPaymentById
};
