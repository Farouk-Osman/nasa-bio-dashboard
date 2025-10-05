import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

async function run(){
  if(!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
  await mongoose.connect(process.env.MONGO_URI);
  const agg = await Publication.aggregate([
    { $match: { topic: { $exists: true } } },
    { $group: { _id: { topic: '$topic', label: '$topicLabel' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);
  console.log('Topic distribution:');
  for (const t of agg) {
    console.log(`#${t._id.topic} (${t._id.label}) -> ${t.count}`);
  }
  await mongoose.disconnect();
}
run().catch(e=>{ console.error(e); process.exit(1); });
