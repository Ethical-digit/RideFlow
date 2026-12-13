import { expireStaleCalls } from "./queue";
import { logger } from "./logger";

let timer: NodeJS.Timeout | null = null;

export function startCallExpiryWorker() {
  if (timer) return;
  timer = setInterval(async () => {
    try {
      const expired = await expireStaleCalls();
      if (expired > 0) {
        logger.info({ expired }, "Auto-expired stale CALLED queue entries");
      }
    } catch (err) {
      logger.error({ err }, "Error running call-expiry worker");
    }
  }, 30_000);
  timer.unref();
  logger.info("Started 30s call-expiry worker");
}
