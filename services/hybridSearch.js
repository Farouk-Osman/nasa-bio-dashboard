import Publication from '../backend/models/Publication.js';
import { generateEmbedding, cosineSimilarity } from '../utils/embeddings.js';

// In-memory caches
const queryCache = new Map(); // key -> { ts, results }
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached(key) {
  const item = queryCache.get(key);
  if (!item) return null;
  if (Date.now() - item.ts > CACHE_TTL_MS) { queryCache.delete(key); return null; }
  return item.results;
}
function setCached(key, results) { queryCache.set(key, { ts: Date.now(), results }); }

function lexicalCandidates(query, limit=200) {
  const tokens = query.trim().split(/\s+/).filter(t=>t.length>2);
  if (!tokens.length) return Publication.find({ title: { $regex: query, $options:'i' } }).limit(limit);
  const andFilter = { $and: tokens.map(t=>({ $or:[ { title:{ $regex:t, $options:'i'} }, { summary:{ $regex:t, $options:'i'} } ] })) };
  return Publication.find(andFilter).limit(limit);
}

export async function hybridSearch(query, { alpha=0.65, minScore=0, mode='auto' }={}) {
  const key = `${mode}|${alpha}|${minScore}|${query}`;
  const cached = getCached(key);
  if (cached) return cached;

  const embeddedCount = await Publication.countDocuments({ embedding: { $exists:true, $ne: [] } });
  if (mode==='text' || embeddedCount===0) {
    const pubs = await lexicalCandidates(query, 100);
    const tokens = query.trim().split(/\s+/).filter(t=>t.length>2);
    const scored = pubs.map(p=>{
      if (!tokens.length) return { p, score:1 };
      const text = (p.title+' '+(p.summary||'')).toLowerCase();
      let matched=0; tokens.forEach(t=>{ if (text.includes(t.toLowerCase())) matched++; });
      return { p, score: matched/tokens.length };
    }).sort((a,b)=>b.score-a.score).slice(0,30).map(o=>({ ...o.p.toObject(), score:o.score, method:'regex' }));
    setCached(key, scored); return scored;
  }
  // semantic + lexical hybrid
  const qEmbedding = await generateEmbedding(query);
  const lex = await lexicalCandidates(query, 250);
  const qTokens = query.trim().split(/\s+/).filter(t=>t.length>2);
  const enriched = [];
  for (const doc of lex) {
    let lexicalScore=1;
    if (qTokens.length) {
      let matched=0; const text=(doc.title+' '+(doc.summary||'')).toLowerCase();
      qTokens.forEach(t=>{ if (text.includes(t.toLowerCase())) matched++; });
      lexicalScore = matched / qTokens.length;
    }
    let vectorScore=0;
    if (Array.isArray(doc.embedding) && doc.embedding.length && qEmbedding.length) {
      vectorScore = cosineSimilarity(qEmbedding, doc.embedding);
    }
    const finalScore = alpha*vectorScore + (1-alpha)*lexicalScore;
    if (finalScore >= minScore) enriched.push({ doc, finalScore, lexicalScore, vectorScore });
  }
  enriched.sort((a,b)=> b.finalScore - a.finalScore);
  const results = enriched.slice(0,30).map(r=>({ ...r.doc.toObject(), score:r.finalScore, vectorScore:r.vectorScore, lexicalScore:r.lexicalScore, method:'hybrid' }));
  setCached(key, results);
  return results;
}

export function cacheStats() { return { size: queryCache.size }; }
