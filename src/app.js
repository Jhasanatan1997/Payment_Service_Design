const express = require("express");
const pinoHttp = require("pino-http");
const logger = require("./config/logger");
const paymentRoutes = require("./routes/paymentRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const errorMiddleware = require("./middlewares/errorMiddleware");

const app = express();

app.use(express.json());
app.use(
  pinoHttp({
    logger
  })
);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use(paymentRoutes);
app.use(webhookRoutes);

app.use(errorMiddleware);

module.exports = app;
