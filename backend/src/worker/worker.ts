import { Logger } from "@nestjs/common";

const logger = new Logger("MaintixWorker");
logger.log("Worker process started. Phase 1 queue processors will be added as automation modules expand.");

setInterval(() => logger.debug("Worker heartbeat"), 60_000);
