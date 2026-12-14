import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGODB_URI.
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required.");
  }

  mongoose.set("strictQuery", true);
  const conn = await mongoose.connect(uri);
  return conn;
}
