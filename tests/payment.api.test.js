const request = require("supertest");
const mongoose = require("mongoose");

jest.mock("../src/config/queue", () => ({
  paymentQueue: {
    add: jest.fn().mockResolvedValue({})
  },
  connection: {}
}));

const app = require("../src/app");
const { connectDatabase } = require("../src/config/database");
const { paymentQueue } = require("../src/config/queue");

beforeAll(async () => {
  await connectDatabase();
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

describe("Payment API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("creates payment and enqueues processing job", async () => {
    const response = await request(app)
      .post("/payments")
      .set("Idempotency-Key", "idem-key-1")
      .send({ amount: 1200 });

    expect(response.statusCode).toBe(201);
    expect(response.body.status).toBe("PENDING");
    expect(paymentQueue.add).toHaveBeenCalledTimes(1);
  });

  test("returns existing payment for duplicate idempotency key", async () => {
    const payload = { amount: 900 };

    const first = await request(app)
      .post("/payments")
      .set("Idempotency-Key", "idem-key-2")
      .send(payload);

    const second = await request(app)
      .post("/payments")
      .set("Idempotency-Key", "idem-key-2")
      .send(payload);

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(200);
    expect(first.body._id).toEqual(second.body._id);
    expect(paymentQueue.add).toHaveBeenCalledTimes(1);
  });
});
