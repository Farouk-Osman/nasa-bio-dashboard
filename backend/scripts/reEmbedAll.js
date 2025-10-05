import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../models/Publication.js';
import { generateEmbedding, getEmbeddingProvider } from '../../utils/embeddings.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) { console.error('[reEmbed] Missing MONGO_URI'); process.exit(1); }

// CLI options: --limit=200 --rate=6 --dry
const args = process.argv.slice(2);
const opts = Object.fromEntries(args.filter(a=>a.includes('=')).map(a=>{ const [k,v] = a.replace(/^--/,'').split('='); return [k,v]; }));
const flag = f => args.includes(`--${f}`);
const limit = opts.limit ? parseInt(opts.limit) : Infinity;
const rate = opts.rate ? parseInt(opts.rate) : 5; // embeddings per second target
const dry = flag('dry');

async function run(){
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  const docs = await Publication.find({}, {_id:1, title:1, summary:1}).lean();
  console.log(`[reEmbed] total=${docs.length} limit=${isFinite(limit)?limit:'∞'} rate=${rate}/s model=${process.env.EMBEDDING_MODEL || 'default'}`);
  let processed=0, updated=0, lastLog=Date.now();
  const start = Date.now();
  for (const d of docs) {
    if (processed >= limit) break;
    processed++;
    const text = (d.summary || d.title || '').slice(0,4000);
    if (!text) continue;
    const vec = await generateEmbedding(text);
    const provider = getEmbeddingProvider() || 'unknown';
    if (!dry) {
      await Publication.updateOne({_id: d._id}, { $set: { embedding: vec, embeddingMeta: { provider, dim: vec.length, createdAt: new Date() } } });
      updated++;
    }
    if (Date.now() - lastLog > 1500) {
      const rateNow = (processed / ((Date.now()-start)/1000)).toFixed(2);
      console.log(`[reEmbed] proc=${processed} upd=${updated} provider=${provider} rate=${rateNow}/s`);
      lastLog = Date.now();
    }
    // simple pacing
    await new Promise(r=>setTimeout(r, 1000/Math.max(1,rate)));
  }
  const duration = ((Date.now()-start)/1000).toFixed(1);
  console.log(`[reEmbed] Done updated=${updated} duration=${duration}s`);
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[reEmbed] Fatal', e); process.exit(1); });
