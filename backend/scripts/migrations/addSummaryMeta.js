import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) { console.error('[migrate] Missing MONGO_URI'); process.exit(1); }

async function run() {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  const query = { $or: [ { summaryMeta: { $exists:false } }, { 'summaryMeta.provider': { $exists:false } } ] };
  const total = await Publication.countDocuments(query);
  console.log('[migrate] to patch:', total);
  if (!total) { await mongoose.disconnect(); return; }
  const cursor = Publication.find(query).cursor();
  let processed=0, updated=0;
  for await (const doc of cursor) {
    processed++;
    const provider = (doc.summary && doc.title && doc.summary === doc.title) ? 'title-fallback' : 'unknown';
    doc.summaryMeta = { provider, updatedAt: new Date(), version:1 };
    await doc.save();
    updated++;
    if (processed % 50 === 0) console.log(`[migrate] processed=${processed} updated=${updated}`);
  }
  console.log(`[migrate] DONE updated=${updated}`);
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[migrate] Fatal', e); process.exit(1); });