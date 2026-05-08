const WebhookEvent = require("../models/webhookEventModel");

async function createIfNotExists(eventId, paymentId, payload) {
  try {
    const event = await WebhookEvent.create({ eventId, paymentId, payload });
    return { created: true, event };
  } catch (error) {
    if (error && error.code === 11000) {
      const existing = await WebhookEvent.findOne({ eventId });
      return { created: false, event: existing };
    }
    throw error;
  }
}

module.exports = {
  createIfNotExists
};
