const mongoose = require("mongoose");

jest.mock("../src/utils/gatewaySimulator", () => ({
  simulateGatewayPayment: jest.fn()
}));

const { connectDatabase } = require("../src/config/database");
const paymentRepository = require("../src/repositories/paymentRepository");
const processingService = require("../src/services/paymentProcessingService");
const { simulateGatewayPayment } = require("../src/utils/gatewaySimulator");

beforeAll(async () => {
  await connectDatabase();
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

describe("Payment retry logic", () => {
  test("reverts payment to PENDING when gateway times out", async () => {
    const payment = await paymentRepository.createPayment({
      amount: 500,
      idempotencyKey: "retry-case-1"
    });

    simulateGatewayPayment.mockRejectedValueOnce(new Error("Gateway timeout"));

    await expect(processingService.processPaymentJob(payment._id.toString())).rejects.toThrow("Gateway timeout");

    const updated = await paymentRepository.findById(payment._id);
    expect(updated.status).toBe("PENDING");
    expect(updated.attempts).toBe(1);
  });

  test("does not overwrite SUCCESS when marking failure after retries", async () => {
    const payment = await paymentRepository.createPayment({
      amount: 800,
      idempotencyKey: "retry-case-final-state"
    });

    await paymentRepository.markSuccess(payment._id.toString(), "gw_final_1");
    await processingService.markAsFailedAfterRetries(payment._id.toString(), "Max retries exceeded");

    const updated = await paymentRepository.findById(payment._id);
    expect(updated.status).toBe("SUCCESS");
    expect(updated.failureReason).toBeUndefined();
  });
});
