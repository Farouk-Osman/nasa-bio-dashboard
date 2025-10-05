import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

async function run(){
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI missing');
  await mongoose.connect(uri);
  const total = await Publication.countDocuments();
  const withSummary = await Publication.countDocuments({ summary: { $exists: true, $ne: '' } });
  const withEmbedding = await Publication.countDocuments({ embedding: { $exists: true, $not: { $size: 0 } } });
  console.log({ total, withSummary, withEmbedding });
  await mongoose.disconnect();
}

run().catch(e=>{console.error(e); process.exit(1);});
