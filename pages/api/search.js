import dbConnect from "../../utils/dbConnect";
import Publication from "../../backend/models/Publication";
import { generateEmbedding, cosineSimilarity } from "../../utils/embeddings";
import fetch from "node-fetch";
import { hybridSearch } from "../../services/hybridSearch";
import { rerankResults } from "../../services/rerank";

export default async function handler(req, res) {
  await dbConnect();
  const { query, mode = "auto" } = req.query;
  const topicFilter = req.query.topic ? parseInt(req.query.topic) : undefined;
  if (!query) return res.status(400).json({ error: "Missing query" });

  try {
    // If semantic mode or auto with embeddings present, attempt semantic search using stored vectors
    if (mode === 'hybrid') {
      const minScore = req.query.minScore ? parseFloat(req.query.minScore) : 0;
      const alpha = req.query.alpha ? parseFloat(req.query.alpha) : 0.65;
      let data = await hybridSearch(query, { alpha, minScore, mode:'hybrid' });
  if (Number.isFinite(topicFilter)) data = data.filter(r => r.topic === topicFilter);
  if (req.query.rerank === '1') data = await rerankResults(query, data);
  return res.json(data);
    }
    if (mode !== "text") {
      const embeddedCount = await Publication.countDocuments({ embedding: { $exists: true, $ne: [] } });
      if (embeddedCount > 0) {
        const qEmbedding = await generateEmbedding(query);
        if (qEmbedding.length) {
          const minScore = req.query.minScore ? parseFloat(req.query.minScore) : 0;
          const vecQuery = { embedding: { $exists: true, $ne: [] } };
          if (Number.isFinite(topicFilter)) vecQuery.topic = topicFilter;
          const candidates = await Publication.find(vecQuery).limit(500);
          const ranked = candidates
            .map((doc) => ({ doc, score: cosineSimilarity(qEmbedding, doc.embedding || []) }))
            .filter(r => r.score >= minScore)
            .sort((a, b) => b.score - a.score)
            .slice(0, 30)
            .map(({ doc, score }) => ({ ...doc.toObject(), score, method: 'vector' }));
          if (req.query.rerank === '1') {
            const reranked = await rerankResults(query, ranked);
            return res.json(reranked);
          }
          return res.json(ranked);
        }
      } else if (process.env.HF_TOKEN) {
        // Use Hugging Face sentence similarity API on-demand without precomputed embeddings
  const simQuery = {};
  if (Number.isFinite(topicFilter)) simQuery.topic = topicFilter;
  const docs = await Publication.find(simQuery).limit(25); // limit to keep latency reasonable
        const sentences = docs.map(d => d.summary || d.title).slice(0, 25);
        const response = await fetch(
          "https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/sentence-similarity",
          {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${process.env.HF_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ inputs: { source_sentence: query, sentences } })
          }
        );
        if (response.ok) {
          const scores = await response.json();
            // scores is an array of numbers corresponding to sentences order
          const ranked = scores
            .map((score, i) => ({ doc: docs[i], score }))
            .sort((a,b)=> b.score - a.score)
            .slice(0, 15)
            .map(({ doc, score }) => ({ ...doc.toObject(), score, method: 'hf-similarity' }));
          if (req.query.rerank === '1') {
            const reranked = await rerankResults(query, ranked);
            return res.json(reranked);
          }
          return res.json(ranked);
        } else {
          console.warn('HF similarity fallback failed', response.status);
        }
      }
    }
    // Regex / token fallback (text mode or when semantic unavailable)
    // Strategy: split query into tokens (>2 chars), require each token to appear in title OR summary (AND logic across tokens)
    const tokens = query.trim().split(/\s+/).filter(t => t.length > 2);
    let mongoFilter;
    if (tokens.length) {
      mongoFilter = {
        $and: tokens.map(t => ({
          $or: [
            { title: { $regex: t, $options: 'i' } },
            { summary: { $regex: t, $options: 'i' } }
          ]
        }))
      };
    } else {
      // fallback to simple phrase match if no valid tokens
      mongoFilter = { title: { $regex: query, $options: 'i' } };
    }

  if (Number.isFinite(topicFilter)) mongoFilter = { $and: [ mongoFilter, { topic: topicFilter } ] };
  let pubs = await Publication.find(mongoFilter).limit(50);
    // If no results with strict AND token match, relax to OR
    if (tokens.length && pubs.length === 0) {
      const orFilter = {
        $or: tokens.map(t => ({
          $or: [
            { title: { $regex: t, $options: 'i' } },
            { summary: { $regex: t, $options: 'i' } }
          ]
        }))
      };
      pubs = await Publication.find(orFilter).limit(100);
    }
    // Simple scoring: fraction of tokens matched (or 1 if phrase fallback)
    const scored = pubs.map(p => {
      if (!tokens.length) return { doc: p, score: 1 };
      const text = ((p.title || '') + ' ' + (p.summary || '')).toLowerCase();
      let matched = 0;
      tokens.forEach(t => { if (text.includes(t.toLowerCase())) matched++; });
      return { doc: p, score: matched / tokens.length };
    })
    .sort((a,b)=> b.score - a.score)
    .slice(0, 15)
    .map(({ doc, score }) => ({ ...doc.toObject(), score, method: 'regex' }));
  let out = scored;
  if (req.query.rerank === '1') out = await rerankResults(query, out);
  res.json(out);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
}
