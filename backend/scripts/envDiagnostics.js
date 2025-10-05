import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) {
  dotenv.config({ path: envLocal });
  console.log('[env] Loaded .env.local');
} else {
  console.warn('[env] .env.local not found');
}

function mask(v) {
  if (!v) return 'MISSING';
  if (v.length <= 8) return '*'.repeat(v.length);
  return v.slice(0,4) + '...' + v.slice(-4);
}

const report = {
  OPENAI_API_KEY: mask(process.env.OPENAI_API_KEY || ''),
  HUGGINGFACE_API: mask(process.env.HUGGINGFACE_API || ''),
  HF_TOKEN: mask(process.env.HF_TOKEN || ''),
  MONGO_URI: process.env.MONGO_URI ? 'SET' : 'MISSING'
};

console.table(report);
console.log('[env] Provider decision (priority):', process.env.OPENAI_API_KEY ? 'openai' : (process.env.HUGGINGFACE_API||process.env.HF_TOKEN ? 'hf' : 'none'));