import "dotenv/config";
import { MongoMemoryServer } from "mongodb-memory-server";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { runDevSeed } from "./seed/seedData.js";

const PORT = Number(process.env.PORT) || 5000;

async function startInMemoryDevServer() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("In-memory MongoDB server cannot be used in production.");
  }

  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);
  const { adminPassword, teamPassword } = await runDevSeed();

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`B2B API server listening on port ${PORT} with in-memory MongoDB`);
    console.log("Dev Admin -> username: eventadmin | password:", adminPassword);
    console.log("Dev Teams -> usernames: neuralsparks, venturegrid | password:", teamPassword);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startInMemoryDevServer().catch((err) => {
  console.error("Failed to start in-memory B2B dev server:", err);
  process.exit(1);
});
