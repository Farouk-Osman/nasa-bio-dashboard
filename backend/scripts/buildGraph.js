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
  if(!uri) throw new Error('MONGO_URI missing');
  await mongoose.connect(uri);
  const pubs = await Publication.find({}, { title:1 }).limit(1500);
  const conceptMap = new Map();
  const edges = new Map();
  const tokenize = t => (t||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>4);
  pubs.forEach(p=>{
    const words = Array.from(new Set(tokenize(p.title)));
    for(let i=0;i<words.length;i++) {
      const w = words[i];
      conceptMap.set(w, (conceptMap.get(w)||0)+1);
      for(let j=i+1;j<words.length;j++) {
        const key = w < words[j] ? w+"|"+words[j] : words[j]+"|"+w;
        edges.set(key, (edges.get(key)||0)+1);
      }
    }
  });
  const nodes = Array.from(conceptMap.entries())
    .filter(([,c])=>c>2)
    .map(([id, count])=>({ id, count }));
  const nodeSet = new Set(nodes.map(n=>n.id));
  const edgeArr = Array.from(edges.entries())
    .map(([k,v])=>{ const [a,b]=k.split('|'); return { source:a, target:b, weight:v }; })
    .filter(e=> nodeSet.has(e.source) && nodeSet.has(e.target) && e.weight>1);
  const out = { generatedAt: new Date().toISOString(), nodeCount: nodes.length, edgeCount: edgeArr.length, nodes, edges: edgeArr };
  fs.writeFileSync(path.join(root,'graph.json'), JSON.stringify(out,null,2));
  console.log('Graph saved to graph.json with', nodes.length, 'nodes');
  await mongoose.disconnect();
}

run().catch(e=>{ console.error(e); process.exit(1); });
