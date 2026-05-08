const mongoose = require("mongoose");

jest.mock("../src/config/queue", () => ({
  paymentQueue: {
    add: jest.fn()
  },
  connection: {}
}));

const { connectDatabase } = require("../src/config/database");
const paymentService = require("../src/services/paymentService");
const Payment = require("../src/models/paymentModel");
const { paymentQueue } = require("../src/config/queue");

beforeAll(async () => {
  await connectDatabase();
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

describe("Payment service resilience", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rolls back pending payment when queue enqueue fails", async () => {
    paymentQueue.add.mockRejectedValueOnce(new Error("Redis unavailable"));

    await expect(
      paymentService.createPayment({ amount: 150, idempotencyKey: "queue-failure-1" })
    ).rejects.toThrow("Redis unavailable");

    const payment = await Payment.findOne({ idempotencyKey: "queue-failure-1" });
    expect(payment).toBeNull();
  });
});
