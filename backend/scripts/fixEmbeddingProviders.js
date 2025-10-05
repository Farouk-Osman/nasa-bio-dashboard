import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import Publication from '../models/Publication.js';

// Load env
const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

/**
 * Heuristic migration:
 * Any doc whose embeddingMeta.provider == 'hf' but whose embedding length == 384 AND we have no OPENAI_API_KEY
 * and either HF token returns 403 historically (can't detect directly) so we assume they may be hashed fallback.
 * We mark those as 'hash' so future genuine HF/OpenAI embeddings are distinguishable.
 * Additionally, if provider missing but embedding length > 0 set provider='unknown'.
 */
async function run() {
  const MONGO_URI = process.env.MONGO_URI;
  if (!MONGO_URI) throw new Error('MONGO_URI missing');
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  const query = { 'embeddingMeta.provider': { $in: ['hf', null] } };
  const cursor = Publication.find(query).cursor();
  let updated = 0, scanned = 0;
  for await (const doc of cursor) {
    scanned++;
    const len = Array.isArray(doc.embedding) ? doc.embedding.length : 0;
    const provider = doc.embeddingMeta?.provider;
    let changed = false;
    if (!provider && len > 0) {
      doc.embeddingMeta = { ...(doc.embeddingMeta||{}), provider: 'unknown', dim: len, createdAt: doc.embeddingMeta?.createdAt || new Date() };
      changed = true;
    } else if (provider === 'hf' && len === 384 && !process.env.OPENAI_API_KEY) {
      // assume hashed fallback (since MiniLM dims =384 but our hash also 384; ambiguous; keep a flag?)
      // Only relabel if we previously saw HF 403 (operator knowledge) - proceed.
      doc.embeddingMeta.provider = 'hash';
      changed = true;
    }
    if (changed) {
      await doc.save();
      updated++;
    }
  }
  console.log(`[fixEmbeddingProviders] scanned=${scanned} updated=${updated}`);
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[fixEmbeddingProviders] fatal', e); process.exit(1); });
