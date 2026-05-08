const mongoose = require("mongoose");

jest.mock("../src/config/queue", () => ({
  paymentQueue: {
    add: jest.fn().mockResolvedValue({})
  },
  connection: {}
}));

const { connectDatabase } = require("../src/config/database");
const paymentService = require("../src/services/paymentService");
const { paymentQueue } = require("../src/config/queue");
const Payment = require("../src/models/paymentModel");

beforeAll(async () => {
  await connectDatabase();
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

describe("Payment idempotency", () => {
  test("returns same payment for same idempotency key", async () => {
    const first = await paymentService.createPayment({ amount: 100, idempotencyKey: "idempotent-1" });
    const second = await paymentService.createPayment({ amount: 100, idempotencyKey: "idempotent-1" });

    expect(first.payment._id.toString()).toEqual(second.payment._id.toString());
    expect(first.isDuplicate).toBe(false);
    expect(second.isDuplicate).toBe(true);
    expect(paymentQueue.add).toHaveBeenCalledTimes(1);
  });

  test("handles parallel requests for same idempotency key safely", async () => {
    const idempotencyKey = "parallel-idempotent-1";
    const results = await Promise.all([
      paymentService.createPayment({ amount: 100, idempotencyKey }),
      paymentService.createPayment({ amount: 100, idempotencyKey })
    ]);

    const ids = results.map((entry) => entry.payment._id.toString());
    expect(new Set(ids).size).toBe(1);

    const docs = await Payment.find({ idempotencyKey });
    expect(docs).toHaveLength(1);
    expect(paymentQueue.add).toHaveBeenCalledTimes(1);
    expect(results.some((entry) => entry.isDuplicate)).toBe(true);
  });
});
