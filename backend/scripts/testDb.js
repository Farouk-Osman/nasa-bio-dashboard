import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Ensure .env.local is loaded (Next.js loads it for the app, but raw node scripts may need manual load)
const root = path.resolve(process.cwd());
const envLocal = path.join(root, ".env.local");
if (fs.existsSync(envLocal)) {
  const parsed = dotenv.config({ path: envLocal });
  if (parsed.error) {
    console.warn("Could not parse .env.local:", parsed.error.message);
  }
} else {
  console.warn(".env.local not found at", envLocal);
}

async function run() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("Environment variables:", Object.keys(process.env).filter(k => k.includes("MONGO") || k.includes("HUG") || k.includes("OPENAI")));
    throw new Error("MONGO_URI not set (ensure .env.local exists and name is exact)");
  }
  console.log("Connecting to", uri);
  const start = Date.now();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const admin = mongoose.connection.db.admin();
  const info = await admin.serverStatus();
  console.log("Connected. Version:", info.version, "Uptime(s):", info.uptime);
  await mongoose.disconnect();
  console.log("Done in", Date.now() - start, "ms");
}

run().catch(e => {
  console.error("DB connection failed:", e.message);
  process.exit(1);
});
