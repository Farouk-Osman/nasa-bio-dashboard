import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import Publication from "../models/Publication.js";
import { generateEmbedding, getEmbeddingProvider } from "../../utils/embeddings.js";

// --- ENV LOADING ---
const root = path.resolve(process.cwd());
const envLocal = path.join(root, ".env.local");
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });
else console.warn("[embed] .env.local not found at", envLocal);

const BATCH_SIZE = parseInt(process.env.EMBED_BATCH || '20');

// CLI: --limit=100 --dry --resume --onlyMissing
const args = process.argv.slice(2);
const opts = Object.fromEntries(
  args
    .filter(a=>a.startsWith('--') && a.includes('='))
    .map(a=>{ const [k,v] = a.replace(/^--/,'').split('='); return [k,v]; })
);
const flag = f => args.includes(`--${f}`);
const limit = opts.limit ? parseInt(opts.limit) : Infinity;
// default: only process missing unless user passes --all
const onlyMissing = !flag('all');
const dry = flag('dry');
const providerChoice = opts.provider; // optional: openai | hf
const startedAt = Date.now();

async function run() {
  const MONGO_URI = process.env.MONGO_URI;
  if (!MONGO_URI) throw new Error("MONGO_URI missing (check .env.local)");
  const haveOpenAI = !!process.env.OPENAI_API_KEY;
  const haveHF = !!(process.env.HUGGINGFACE_API || process.env.HF_TOKEN);
  console.log(`[embed] env detect -> OPENAI: ${haveOpenAI} HF: ${haveHF}`);
  if (!haveOpenAI && !haveHF) {
    console.error("No embedding provider keys set (need OPENAI_API_KEY or HF_TOKEN / HUGGINGFACE_API). Aborting.");
    process.exit(1);
  }
  const provider = providerChoice || (haveOpenAI ? 'openai' : 'hf');
  console.log(`[embed] Provider selected: ${provider}`);
  console.log(`[embed] Connecting to DB: ${MONGO_URI}`);
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 });

  const query = onlyMissing ? { $or: [ { embedding: { $exists: false } }, { embedding: { $size: 0 } } ] } : {};
  const totalCandidates = await Publication.countDocuments(query);
  console.log(`[embed] Candidates: ${totalCandidates} (limit=${isFinite(limit)?limit:'∞'}) batch=${BATCH_SIZE}`);
  if (totalCandidates === 0) { console.log('[embed] Nothing to do.'); await mongoose.disconnect(); return; }

  const cursor = Publication.find(query).cursor();
  let batch = [];
  let processed = 0;
  let updated = 0;
  let lastLog = Date.now();
  for await (const doc of cursor) {
    if (processed >= limit) break;
    batch.push(doc);
    if (batch.length >= BATCH_SIZE) {
      if (!dry) updated += await processBatch(batch);
      processed += batch.length;
      const now = Date.now();
      if (now - lastLog > 1500) {
        const rate = (processed / ((now - startedAt)/1000)).toFixed(2);
        console.log(`[embed] processed=${processed} updated=${updated} rate=${rate}/s`);
        lastLog = now;
      }
      batch = [];
    }
  }
  if (batch.length && processed < limit) {
    if (!dry) updated += await processBatch(batch);
    processed += batch.length;
    const now = Date.now();
    const rate = (processed / ((now - startedAt)/1000)).toFixed(2);
    console.log(`[embed] processed=${processed} updated=${updated} rate=${rate}/s`);
  }
  if (dry) console.log('[embed] Dry run complete (no writes).');
  await mongoose.disconnect();
  const duration = ((Date.now() - startedAt)/1000).toFixed(1);
  console.log(`[embed] Done. updated=${updated} duration=${duration}s`);
}

async function processBatch(docs) {
  let count = 0;
  for (const d of docs) {
    try {
      const text = (d.summary || d.title || '').slice(0, 2000);
      if (!text) continue;
      const vec = await generateEmbedding(text);
      const providerUsed = getEmbeddingProvider() || (process.env.OPENAI_API_KEY ? 'openai' : (process.env.HUGGINGFACE_API || process.env.HF_TOKEN ? 'hf' : 'hash'));
      d.embedding = vec;
      if (vec && vec.length) {
        d.embeddingMeta = {
          provider: providerUsed,
          dim: vec.length,
          createdAt: new Date()
        };
      }
      if (!Array.isArray(d.embedding) || d.embedding.length === 0) {
        console.warn('[embed] Empty embedding for', d._id.toString(), 'summary length', text.length);
      }
      await d.save();
      count++;
    } catch (e) {
      console.error("[embed] Failed", d._id.toString(), e.message);
    }
  }
  return count;
}

run().catch(e=>{ console.error('[embed] Fatal:', e); process.exit(1); });
