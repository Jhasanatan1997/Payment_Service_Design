const webhookService = require("../services/webhookService");

async function handleWebhook(req, res, next) {
  try {
    const result = await webhookService.handleWebhook(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  handleWebhook
};
