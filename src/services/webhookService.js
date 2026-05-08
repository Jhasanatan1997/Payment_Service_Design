const paymentRepository = require("../repositories/paymentRepository");
const webhookRepository = require("../repositories/webhookRepository");
const { NotFoundError, ValidationError } = require("../utils/errors");
const logger = require("../config/logger");

const FINAL_STATES = new Set(["SUCCESS", "FAILED"]);

async function handleWebhook(payload) {
  const { eventId, paymentId, status, reason, gatewayReference } = payload || {};

  if (!eventId || !paymentId || !status) {
    throw new ValidationError("eventId, paymentId and status are required");
  }

  const payment = await paymentRepository.findById(paymentId);
  if (!payment) {
    throw new NotFoundError("Payment not found");
  }

  const dedupe = await webhookRepository.createIfNotExists(eventId, payment._id, payload);
  if (!dedupe.created) {
    logger.info({ eventId, paymentId }, "Duplicate webhook ignored");
    return { duplicate: true, payment };
  }

  if (FINAL_STATES.has(payment.status) && payment.status !== status) {
    logger.warn(
      { eventId, paymentId, existingStatus: payment.status, incomingStatus: status },
      "Conflicting webhook state ignored"
    );
    return { duplicate: false, conflict: true, payment };
  }

  let updated = null;
  if (status === "SUCCESS") {
    updated = await paymentRepository.markSuccess(paymentId, gatewayReference);
  } else if (status === "FAILED") {
    updated = await paymentRepository.markFailed(paymentId, reason || "Webhook failure");
  } else if (status === "PROCESSING") {
    updated = await paymentRepository.transitionStatusIfCurrent(
      paymentId,
      ["PENDING", "PROCESSING"],
      "PROCESSING"
    );
  } else {
    throw new ValidationError("Unsupported webhook status");
  }

  logger.info({ eventId, paymentId, status }, "Webhook processed");
  return { duplicate: false, conflict: false, payment: updated || payment };
}

module.exports = {
  handleWebhook
};
