import path from "node:path";
import dotenv from "dotenv";
import { loadApiConfig } from "@paradigm-shift/config";
import { Logger } from "nestjs-pino";
import { createConfiguredApp } from "./app.factory";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function bootstrap(): Promise<void> {
  const config = loadApiConfig(process.env);
  const app = await createConfiguredApp(config);
  const logger = app.get(Logger);

  await app.listen(config.port, config.host);
  logger.log(
    `PARADIGM SHIFT API listening on http://${config.host}:${config.port}${config.apiPrefix}`,
    "Bootstrap",
  );
}

void bootstrap().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Unknown startup failure";
  console.error(`Fatal API startup error: ${message}`);
  process.exit(1);
});
