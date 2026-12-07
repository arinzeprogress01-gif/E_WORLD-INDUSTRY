
import app from "./src/app.js";
import { config } from "./src/config/app.config.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "./src/config/database.js";

let server;
let shuttingDown = false;

async function startServer() {
  await connectDatabase();

  server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`E-WORLD API listening on port ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;
  console.log(`${signal} received. Shutting down E-WORLD API...`);

  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
    });
  }

  try {
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error("Shutdown failed:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
  shutdown("UNHANDLED_REJECTION");
});

startServer().catch((error) => {
  console.error("Unable to start E-WORLD API:", error.message);
  process.exit(1);
});