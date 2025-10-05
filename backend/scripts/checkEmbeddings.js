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
  const c = await Publication.countDocuments({ embedding: { $exists:true, $ne: [] } });
  console.log('embedded', c);
  const sample = await Publication.findOne({ embedding: { $exists:true, $ne: [] } }, { embedding:1 });
  if (sample) console.log('sample length', sample.embedding.length);
  await mongoose.disconnect();
})();
