import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { config } from "./config/env.js";
import Conversation from "./models/Conversation.js";
import User from "./models/User.js";

async function start() {
  await connectDatabase();
  await Promise.all([User.init(), Conversation.init()]);

  const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`Kindred server listening on port ${config.port}.`);
  });

  async function shutdown() {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch((error) => {
  console.error(
    "Server startup failed. Check MongoDB connectivity and configuration.",
  );
  console.error(error.name);
  process.exit(1);
});
