import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) { console.error('[entities] Missing MONGO_URI'); process.exit(1); }

// Simple domain dictionaries (expandable)
const ORGANISMS = ['arabidopsis','yeast','mouse','mice','rat','human','plant','plants'];
const PHYSIO = ['bone','muscle','immune','cardio','cardiovascular','microbiome','bacteria'];
const SPACE = ['microgravity','spaceflight','iss','orbit','radiation','cosmic'];
const STOP = new Set(['the','of','and','in','on','for','to','a','an','by','with']);

function extractCategories(text) {
  if (!text) return [];
  const t = text.toLowerCase();
  const tokens = t.split(/[^a-z0-9]+/).filter(x=>x && !STOP.has(x));
  const set = new Set();
  for (const tok of tokens) {
    if (ORGANISMS.includes(tok)) set.add(tok);
    if (PHYSIO.includes(tok)) set.add(tok);
    if (SPACE.includes(tok)) set.add(tok);
  }
  return [...set];
}

async function run(){
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  const cursor = Publication.find({}).cursor();
  let processed=0, updated=0;
  for await (const doc of cursor) {
    processed++;
    const cats = extractCategories(doc.title + ' ' + (doc.summary||''));
    if (cats.length && JSON.stringify(cats) !== JSON.stringify(doc.categories||[])) {
      doc.categories = cats;
      await doc.save();
      updated++;
    }
    if (processed % 100 === 0) console.log(`[entities] processed=${processed} updated=${updated}`);
  }
  console.log(`[entities] DONE updated=${updated}`);
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[entities] Fatal', e); process.exit(1); });
