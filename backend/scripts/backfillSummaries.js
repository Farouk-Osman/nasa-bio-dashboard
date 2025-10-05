import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

const HF_KEY = process.env.HUGGINGFACE_API || process.env.HF_TOKEN;
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) { console.error('[backfill] Missing MONGO_URI'); process.exit(1); }

const args = process.argv.slice(2);
const opts = Object.fromEntries(args.filter(a=>a.startsWith('--') && a.includes('=')).map(a=>{const [k,v]=a.replace(/^--/,'').split('=');return [k,v];}));
const flag = f => args.includes(`--${f}`);
const limit = opts.limit ? parseInt(opts.limit) : Infinity;
const dry = flag('dry');
const force = flag('force');
const model = opts.model || 'facebook/bart-large-cnn';
const version = 1;

console.log(`[backfill] options -> limit=${isFinite(limit)?limit:'∞'} dry=${dry} force=${force} model=${model}`);
if (!HF_KEY) {
  console.warn('[backfill] No HF key found; abort (nothing to improve).');
  process.exit(0);
}

async function retryFetch(url, options, { retries=3, backoff=800 }={}) {
  for (let i=0;i<=retries;i++) {
    const resp = await fetch(url, options);
    if (resp.ok) return resp;
    if (![429,503].includes(resp.status) || i===retries) return resp;
    await new Promise(r=>setTimeout(r, backoff * Math.pow(2,i)));
  }
}

const STOPWORDS = new Set(['the','of','in','and','on','for','a','to','with','by','from','at','an','is','are','into','under','during','using','use','effect','effects']);
function keywordFallback(text) {
  const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(t=>t && !STOPWORDS.has(t));
  const uniq = [...new Set(tokens)];
  const top = uniq.slice(0, Math.min(6, uniq.length));
  if (!top.length) return text;
  return 'Focus: ' + top.join(', ');
}
async function generateSummary(text) {
  const input = text.slice(0, 4000);
  const resp = await retryFetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${HF_KEY}`, 'Content-Type':'application/json' },
    body: JSON.stringify({ inputs: input, parameters: { max_length: 120 } })
  });
  if (!resp) return null;
  if (resp.status === 503) {
    const body = await resp.json().catch(()=>({}));
    const wait = (body.estimated_time ? (body.estimated_time*1000) : 5000);
    console.log(`[backfill] Model loading... waiting ${wait}ms`);
    await new Promise(r=>setTimeout(r, wait));
    return generateSummary(text);
  }
  if (resp.status === 403) {
    return keywordFallback(text);
  }
  if (!resp.ok) {
    const t = await resp.text();
    console.warn('[backfill] summarization non-200', resp.status, t.slice(0,120));
    return keywordFallback(text);
  }
  const data = await resp.json();
  const summary = Array.isArray(data) ? (data[0]?.summary_text || null) : (data.summary_text || null);
  return summary || keywordFallback(text);
}

async function run() {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  console.log('[backfill] Connected to MongoDB');
  const baseQuery = force ? {} : { $or: [ { summary: { $exists:false } }, { summaryMeta: { $exists:false } }, { 'summaryMeta.provider': 'title-fallback' } ] };
  const total = await Publication.countDocuments(baseQuery);
  console.log(`[backfill] Candidates=${total}`);
  if (total===0) { console.log('[backfill] Nothing to do.'); await mongoose.disconnect(); return; }
  const cursor = Publication.find(baseQuery).cursor();
  let processed=0, updated=0, skipped=0;
  for await (const doc of cursor) {
    if (processed >= limit) break;
    processed++;
    const sourceText = doc.title;
    if (!sourceText) { skipped++; continue; }
    const newSummary = await generateSummary(sourceText);
    if (!newSummary) { skipped++; continue; }
    if (!dry) {
      doc.summary = newSummary;
      let provider = 'hf-bart';
      if (newSummary.startsWith('Focus:')) provider = 'keyword-fallback';
      doc.summaryMeta = { provider, model: provider==='hf-bart'?model:undefined, updatedAt: new Date(), version };
      await doc.save();
      updated++;
    }
    if (processed % 25 === 0) console.log(`[backfill] processed=${processed} updated=${updated} skipped=${skipped}`);
  }
  console.log(`[backfill] DONE processed=${processed} updated=${updated} skipped=${skipped}`);
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[backfill] Fatal', e); process.exit(1); });
