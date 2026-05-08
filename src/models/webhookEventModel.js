const mongoose = require("mongoose");

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    payload: {
      type: Object,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports = mongoose.model("WebhookEvent", webhookEventSchema);
