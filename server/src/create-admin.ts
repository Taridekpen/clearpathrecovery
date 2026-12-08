import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "node:path";
import { hashPassword, User } from "./models";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/funds_recovery");
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new Error("An account already exists for ADMIN_EMAIL.");
  const admin = new User({ fullName: process.env.ADMIN_NAME || "Administrator", email, phone: "Not provided", country: "Not provided", role: "admin" });
  admin.passwordHash = await hashPassword(password);
  await admin.save();
  console.info(`Administrator created: ${admin.email}`);
  await mongoose.disconnect();
}

void createAdmin().catch(async (error) => {
  console.error(error.message || error);
  await mongoose.disconnect();
  process.exit(1);
});
