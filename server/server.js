import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`B2B API server listening on port ${PORT} (${process.env.NODE_ENV || "development"})`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start B2B API server:", err);
  process.exit(1);
});
