import fetch from "node-fetch";
// Lazy local model loader reference
let localEmbedModel = null;
let hfDisabled = false;
let currentProvider = null;
export function getEmbeddingProvider(){ return currentProvider; }

async function retryFetch(url, options, { retries = 3, backoff = 600 } = {}) {
  let attempt = 0;
  while (attempt <= retries) {
    const resp = await fetch(url, options);
    if (resp.ok) return resp;
    const status = resp.status;
    if (![429, 503, 524].includes(status) || attempt === retries) return resp;
    await new Promise(r => setTimeout(r, backoff * Math.pow(2, attempt)));
    attempt++;
  }
}

// Generate embedding using OpenAI (preferred) else Hugging Face MiniLM
export async function generateEmbedding(text) {
  if (!text) return [];
  // Trim extremely long text to keep API latency & token usage manageable
  const input = text.slice(0, 4000);
  // Read env dynamically (important: embedding script loads dotenv AFTER module import)
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  const HF_FEATURE_TOKEN = process.env.HUGGINGFACE_API || process.env.HF_TOKEN;
  const HF_MODEL = process.env.EMBEDDING_MODEL || 'sentence-transformers/all-MiniLM-L6-v2';
  const OPENAI_MODEL = process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small';

  if (OPENAI_API_KEY) {
    const resp = await retryFetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({ input, model: OPENAI_MODEL }),
    });
    if (!resp) return [];
    const data = await resp.json();
    const vec = data.data?.[0]?.embedding || [];
    if (vec.length) currentProvider = 'openai';
    return vec;
  }
  if (!OPENAI_API_KEY && HF_FEATURE_TOKEN && !hfDisabled) {
    const resp = await retryFetch(
      `https://api-inference.huggingface.co/pipeline/feature-extraction/${HF_MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_FEATURE_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: input }),
      }
    );
    if (!resp) {
      console.warn('[hf-embed] No response object');
    } else {
    const status = resp.status;
    const raw = await resp.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = raw; }

    // Handle common error structures
    if (status >= 400) {
  console.warn('[hf-embed] HTTP', status, 'body snippet:', raw.slice(0, 180));
  if (status === 403) { hfDisabled = true; }
    } else if (data && data.error) {
      console.warn('[hf-embed] API error:', data.error);
    } else if (data && data.estimated_time) {
      console.warn('[hf-embed] Model loading, estimated_time=', data.estimated_time);
    } else if (data && Array.isArray(data)) {
      if (data.length && Array.isArray(data[0])) {
        const tokenVectors = data;
        const length = tokenVectors[0].length;
        const avg = new Array(length).fill(0);
        for (const vec of tokenVectors) {
          for (let i = 0; i < length; i++) avg[i] += vec[i];
        }
        for (let i = 0; i < length; i++) avg[i] /= tokenVectors.length;
        if (process.env.DEBUG_EMBED) console.log('[hf-embed] pooled len', avg.length, 'sample', avg.slice(0,5));
  if (avg.length) { currentProvider='hf'; return avg; }
      } else if (data.length && typeof data[0] === 'number') {
        if (process.env.DEBUG_EMBED) console.log('[hf-embed] direct vector len', data.length, 'sample', data.slice(0,5));
  if (data.length) { currentProvider='hf'; return data; }
      } else {
        console.warn('[hf-embed] Unexpected array shape. First element type:', typeof data[0]);
      }
    } else {
      console.warn('[hf-embed] Unexpected response type. Raw snippet:', raw.slice(0, 160));
    }
    }
  }
  // Local fallback: try @xenova/transformers sentence-transformer
  try {
    if (!localEmbedModel) {
      const { pipeline } = await import('@xenova/transformers');
      localEmbedModel = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    const output = await localEmbedModel(input, { pooling: 'mean', normalize: true });
  if (Array.isArray(output?.data)) { currentProvider='local'; return Array.from(output.data); }
  } catch (e) {
    console.warn('[local-embed] model load failed, using hashed fallback:', e.message);
  }

  // Deterministic hashed fallback embedding (pseudo)
  const dim = 384;
  const vec = new Array(dim).fill(0);
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    const idx = code % dim;
    vec[idx] += ((code * 13) % 97) / 97;
  }
  // L2 normalize
  let norm = 0; for (const v of vec) norm += v*v; norm = Math.sqrt(norm) || 1;
  for (let i=0;i<dim;i++) vec[i] /= norm;
  if (process.env.DEBUG_EMBED) console.log('[hash-embed] generated vector len', vec.length);
  currentProvider='hash';
  return vec;
}

export function cosineSimilarity(a, b) {
  if (!a.length || !b.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

// Batch helper (sequential with optional rate limiting) for re-embedding scripts
export async function generateEmbeddingsBatch(texts, { ratePerSecond = 4 } = {}) {
  const delay = ms => new Promise(r=>setTimeout(r, ms));
  const interval = 1000 / Math.max(1, ratePerSecond);
  const out = [];
  let last = 0;
  for (let i=0;i<texts.length;i++) {
    const now = Date.now();
    const wait = last ? interval - (now - last) : 0;
    if (wait > 5) await delay(wait);
    const emb = await generateEmbedding(texts[i]);
    out.push(emb);
    last = Date.now();
  }
  return out;
}
