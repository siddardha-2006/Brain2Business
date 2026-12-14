import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { runDevSeed } from "./seedData.js";

async function seed() {
  await connectDB();
  const { adminPassword, teamPassword } = await runDevSeed();
  console.log("Local dev seed completed.");
  console.log("Dev Admin -> username: eventadmin | password:", adminPassword);
  console.log("Dev Teams -> usernames: neuralsparks, venturegrid | password:", teamPassword);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
