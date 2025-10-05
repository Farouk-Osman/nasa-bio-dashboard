import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Publication from '../models/Publication.js';

const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) { console.error('[cluster] Missing MONGO_URI'); process.exit(1); }

// Simple KMeans implementation (L2) for small dataset
function kmeans(vectors, k=8, iters=15) {
  const dim = vectors[0].length;
  // init: pick first k
  let centroids = vectors.slice(0,k).map(v=>v.slice());
  for (let iter=0; iter<iters; iter++) {
    const groups = Array.from({length:k}, ()=>[]);
    for (const v of vectors) {
      let best=-1, bestD=Infinity;
      for (let c=0;c<k;c++) {
        let d=0; for (let i=0;i<dim;i++){ const diff=v[i]-centroids[c][i]; d+= diff*diff; }
        if (d<bestD){ bestD=d; best=c; }
      }
      groups[best].push(v);
    }
    // recompute
    for (let c=0;c<k;c++) {
      if (groups[c].length===0) continue;
      centroids[c].fill(0);
      for (const v of groups[c]) { for (let i=0;i<dim;i++) centroids[c][i]+=v[i]; }
      for (let i=0;i<dim;i++) centroids[c][i]/=groups[c].length;
    }
  }
  // final assignment
  const assignments = [];
  for (const v of vectors) {
    let best=-1, bestD=Infinity;
    for (let c=0;c<k;c++) { let d=0; for (let i=0;i<dim;i++){ const diff=v[i]-centroids[c][i]; d+= diff*diff; } if (d<bestD){bestD=d;best=c;} }
    assignments.push(best);
  }
  return assignments;
}

async function run(){
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  const docs = await Publication.find({ embedding: { $exists:true, $ne: [] } }, { embedding:1, _id:1, title:1 }).lean();
  if (!docs.length) { console.log('[cluster] No embeddings.'); await mongoose.disconnect(); return; }
  const vectors = docs.map(d=>d.embedding);
  const k = Math.min(10, Math.max(4, Math.round(Math.sqrt(docs.length/50))));
  console.log(`[cluster] k=${k} docs=${docs.length}`);
  const assigns = kmeans(vectors, k);
  // derive simple labels: most frequent token in titles for cluster
  const clusterTokens = Array.from({length:k}, ()=>({freq:{}, top:'Cluster'}));
  for (let i=0;i<docs.length;i++) {
    const cid = assigns[i];
    const toks = docs[i].title.toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>4);
    for (const t of toks) clusterTokens[cid].freq[t]=(clusterTokens[cid].freq[t]||0)+1;
  }
  clusterTokens.forEach(c=>{ let best='Cluster'; let max=0; for (const [w,f] of Object.entries(c.freq)) { if (f>max){max=f;best=w;} } c.top=best; });
  // update DB
  const bulk = Publication.collection.initializeUnorderedBulkOp();
  for (let i=0;i<docs.length;i++) {
    bulk.find({ _id: docs[i]._id }).update({ $set: { topic: assigns[i], topicLabel: clusterTokens[assigns[i]].top } });
  }
  if (bulk.length) {
    await bulk.execute();
    console.log('[cluster] updated assignments');
  }
  await mongoose.disconnect();
}

run().catch(e=>{ console.error('[cluster] Fatal', e); process.exit(1); });
