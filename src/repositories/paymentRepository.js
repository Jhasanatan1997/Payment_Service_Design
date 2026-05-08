const Payment = require("../models/paymentModel");

async function createPayment({ amount, idempotencyKey }) {
  return Payment.create({ amount, idempotencyKey, status: "PENDING" });
}

async function findById(id) {
  return Payment.findById(id);
}

async function findByIdempotencyKey(idempotencyKey) {
  return Payment.findOne({ idempotencyKey });
}

async function deletePendingPayment(paymentId) {
  return Payment.deleteOne({ _id: paymentId, status: "PENDING" });
}

async function transitionStatusIfCurrent(paymentId, fromStatuses, toStatus, extraUpdates = {}) {
  const statuses = Array.isArray(fromStatuses) ? fromStatuses : [fromStatuses];
  return Payment.findOneAndUpdate(
    { _id: paymentId, status: { $in: statuses } },
    { $set: { status: toStatus, ...extraUpdates } },
    { new: true }
  );
}

async function markSuccess(paymentId, gatewayReference) {
  return transitionStatusIfCurrent(paymentId, ["PROCESSING", "PENDING"], "SUCCESS", {
    gatewayReference,
    failureReason: undefined
  });
}

async function markFailed(paymentId, reason, force = false) {
  if (force) {
    return Payment.findByIdAndUpdate(
      paymentId,
      { $set: { status: "FAILED", failureReason: reason } },
      { new: true }
    );
  }

  return transitionStatusIfCurrent(paymentId, ["PROCESSING", "PENDING"], "FAILED", {
    failureReason: reason
  });
}

async function incrementAttempts(paymentId) {
  return Payment.findByIdAndUpdate(paymentId, { $inc: { attempts: 1 } }, { new: true });
}

module.exports = {
  createPayment,
  findById,
  findByIdempotencyKey,
  deletePendingPayment,
  transitionStatusIfCurrent,
  markSuccess,
  markFailed,
  incrementAttempts
};
