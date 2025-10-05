import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import Publication from '../models/Publication.js';

async function run(){
  const root = path.resolve(process.cwd());
  const envLocal = path.join(root, '.env.local');
  if (fs.existsSync(envLocal)) dotenv.config({path: envLocal});
  const uri = process.env.MONGO_URI;
  if(!uri) throw new Error('MONGO_URI missing');
  await mongoose.connect(uri);
  const count = await Publication.countDocuments({ embedding: { $exists: true, $not: { $size: 0 } } });
  const sample = await Publication.findOne({ embedding: { $exists: true, $not: { $size: 0 } } }).lean();
  console.log('nonEmptyEmbeddings:', count);
  if(sample) console.log('sample length:', sample.embedding.length, 'first10:', sample.embedding.slice(0,10));
  await mongoose.disconnect();
}
run().catch(e=>{ console.error(e); process.exit(1); });
