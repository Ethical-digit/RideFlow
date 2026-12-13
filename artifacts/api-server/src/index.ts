import app from "./app";
import { logger } from "./lib/logger";
import { seedDatabaseIfEmpty } from "./lib/seed";
import { startCallExpiryWorker } from "./lib/worker";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function bootstrap() {
  try {
    await seedDatabaseIfEmpty();
  } catch (err) {
    logger.error({ err }, "Seed check failed during startup");
  }

  startCallExpiryWorker();

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "OAU RideFlow API server listening");
  });
}

bootstrap();
