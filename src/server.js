const app = require("./app");
const env = require("./config/env");
const { connectDatabase } = require("./config/database");
const logger = require("./config/logger");

async function start() {
  await connectDatabase();
  app.listen(env.port, () => {
    logger.info({ port: env.port }, "API server started");
  });
}

start().catch((error) => {
  logger.error({ error: error.message }, "Unable to start server");
  process.exit(1);
});
