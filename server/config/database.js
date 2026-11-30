import mongoose from "mongoose";
import { config } from "./env.js";

async function connectDatabase() {
  await mongoose.connect(config.mongoUri);
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

export { connectDatabase, disconnectDatabase };
