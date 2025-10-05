import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root,'.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS:8000 });
  const doc = await Publication.findOne({}).lean();
  console.log(Object.keys(doc));
  console.log('embedding type', typeof doc.embedding, 'isArray', Array.isArray(doc.embedding), 'len', doc.embedding?.length);
  await mongoose.disconnect();
})();
