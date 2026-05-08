const paymentService = require("../services/paymentService");

async function createPayment(req, res, next) {
  try {
    const idempotencyKey = req.header("Idempotency-Key");
    const { amount } = req.body;
    const result = await paymentService.createPayment({ amount, idempotencyKey });
    res.status(result.isDuplicate ? 200 : 201).json(result.payment);
  } catch (error) {
    next(error);
  }
}

async function getPayment(req, res, next) {
  try {
    const payment = await paymentService.getPaymentById(req.params.id);
    res.status(200).json(payment);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPayment,
  getPayment
};
