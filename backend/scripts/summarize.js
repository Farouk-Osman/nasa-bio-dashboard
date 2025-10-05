import fs from "fs";
import path from "path";
import csvParser from "csv-parser";
import mongoose from "mongoose";
import Publication from "../models/Publication.js";
import fetch from "node-fetch";
import dotenv from "dotenv";

// ---- ENV LOADING ----
const root = path.resolve(process.cwd());
const envLocal = path.join(root, ".env.local");
if (fs.existsSync(envLocal)) {
  dotenv.config({ path: envLocal });
} else {
  console.warn("[summarize] .env.local not found at", envLocal);
}

const HUGGINGFACE_API = process.env.HUGGINGFACE_API;
const SUMMARIZATION_MODEL = process.env.SUMMARIZATION_MODEL || 'facebook/bart-large-cnn';
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("MONGO_URI missing. Add it to .env.local");
  process.exit(1);
}

// ---- CLI OPTIONS ----
// Flags: --file=SB_publications.csv --limit=50 --mode=summary|title --skipExisting
const args = process.argv.slice(2);
// Basic parse for --key=value, plus positional flags
const opts = Object.fromEntries(
  args.filter(a => a.includes("=")).map(a => { const idx = a.indexOf("="); const k = a.slice(0, idx).replace(/^--/, ''); const v = a.slice(idx+1); return [k, v]; })
);
const hasFlag = name => args.includes(`--${name}`);

// Accept also patterns like --limit=50 or fallback to scanning e.g., --limit 50 (if user uses space) — implement simple fallback
for (let i=0;i<args.length;i++) {
  if (args[i] === '--limit' && args[i+1]) opts.limit = args[i+1];
  if (args[i] === '--file' && args[i+1]) opts.file = args[i+1];
  if (args[i] === '--mode' && args[i+1]) opts.mode = args[i+1];
}

let filePath = opts.file || 'SB_publications.csv';
let limit = opts.limit ? parseInt(opts.limit) : Infinity;
let mode = opts.mode || (HUGGINGFACE_API ? 'summary' : 'title');
const skipExisting = hasFlag('skipExisting');

// Explicit override if raw arg present (defensive)
if (args.some(a => a.startsWith('--mode=title'))) mode = 'title';
if (args.some(a => a.startsWith('--mode=summary'))) mode = 'summary';
if (args.some(a => /^--limit=\d+/.test(a))) { const v = args.find(a=>/^--limit=\d+/.test(a)).split('=')[1]; limit = parseInt(v); }

console.log(`[summarize] Options -> file=${filePath} mode=${mode} limit=${limit} skipExisting=${skipExisting}`);

if (!fs.existsSync(filePath)) {
  console.error(`[summarize] CSV file not found: ${filePath}`);
  process.exit(1);
}

await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 });
console.log("[summarize] Connected to MongoDB");

// ---- SUMMARIZATION ----
async function summarizeText(text) {
  if (mode === "title") return text; // fast path
  if (!HUGGINGFACE_API) return text; // fallback
  try {
    const response = await fetch(
      `https://api-inference.huggingface.co/models/${SUMMARIZATION_MODEL}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${HUGGINGFACE_API}`, "Content-Type": "application/json" },
        body: JSON.stringify({ inputs: text, parameters: { max_length: 120 } }),
      }
    );
    if (!response.ok) {
      const txt = await response.text();
      console.warn("[summarize] HF API non-200:", response.status, txt.slice(0,200));
      return text;
    }
    const result = await response.json();
    return result[0]?.summary_text || text;
  } catch (e) {
    console.warn("[summarize] Summarization failed, using title. Reason:", e.message);
    return text;
  }
}

let processed = 0;
let inserted = 0;
let skipped = 0;
let loggedKeys = false;

const stream = fs.createReadStream(filePath)
  .pipe(csvParser())
  .on("data", async (row) => {
    stream.pause(); // backpressure control
    try {
      if (processed >= limit) {
        stream.destroy();
        return;
      }
      processed++;
      // Normalize keys (remove BOM, trim, lowercase)
      const normalized = {};
      for (const [k,v] of Object.entries(row)) {
        const nk = k.replace(/^\ufeff/, '').trim().toLowerCase();
        normalized[nk] = typeof v === 'string' ? v.trim() : v;
      }
      if (!loggedKeys) {
        console.log('[summarize] Detected columns:', Object.keys(normalized));
        loggedKeys = true;
      }
      let Title = normalized.title || normalized['paper title'];
      let Link = normalized.link || normalized.url || normalized['paper link'];
      // Fallback: guess title as first non-URL value and link as first URL
      if (!Title) {
        const values = Object.values(row).filter(Boolean);
        const urlRegex = /https?:\/\//i;
        if (values.length) {
          const urlVal = values.find(v=> typeof v === 'string' && urlRegex.test(v));
          const nonUrl = values.find(v=> typeof v === 'string' && !urlRegex.test(v));
          if (!Title && nonUrl) Title = nonUrl;
          if (!Link && urlVal) Link = urlVal;
        }
      }
      if (!Title) {
        skipped++;
        if (processed % 50 === 0) console.warn(`[summarize] ${processed} rows processed; still missing Title in current row.`);
        stream.resume();
        return;
      }
      const Year = normalized.year ? parseInt(normalized.year) : undefined;
      // Avoid duplicates by title
      if (skipExisting) {
        const exists = await Publication.findOne({ title: Title }).select('_id');
        if (exists) {
          skipped++;
          if (processed % 25 === 0) console.log(`[summarize] processed=${processed} inserted=${inserted} skipped=${skipped}`);
          stream.resume();
          return;
        }
      }
      const summary = await summarizeText(Title);
      const summaryMeta = {
        provider: (mode === 'summary' && HUGGINGFACE_API) ? `hf:${SUMMARIZATION_MODEL.split('/').pop()}` : 'title-fallback',
        model: (mode === 'summary' && HUGGINGFACE_API) ? SUMMARIZATION_MODEL : undefined,
        updatedAt: new Date(),
        version: 1
      };
      const updateRes = await Publication.updateOne(
        { title: Title },
        { $setOnInsert: {
            title: Title,
            year: Year ? parseInt(Year) : undefined,
            summary,
            summaryMeta,
            categories: [],
            link: Link,
            embedding: []
          }
        },
        { upsert: true }
      );
  if (updateRes.upsertedCount === 1) inserted++; else skipped++;
  if (processed % 25 === 0) console.log(`[summarize] processed=${processed} inserted=${inserted} skipped=${skipped}`);
    } catch (e) {
      console.error("[summarize] Error row:", e.message);
    } finally {
      stream.resume();
    }
  })
  .on("close", finish)
  .on("end", finish)
  .on("error", (e) => {
    console.error("[summarize] Stream error:", e.message);
    finish();
  });

async function finish() {
  console.log(`[summarize] DONE processed=${processed} inserted=${inserted} skipped=${skipped}`);
  await mongoose.disconnect();
  process.exit(0);
}