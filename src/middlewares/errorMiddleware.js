const logger = require("../config/logger");
const { AppError } = require("../utils/errors");

function errorMiddleware(error, req, res, next) {
  logger.error(
    {
      err: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method
    },
    "Unhandled request error"
  );

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  return res.status(500).json({ message: "Internal server error" });
}

module.exports = errorMiddleware;
