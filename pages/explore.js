import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';

const fetcher = (url) => fetch(url).then(r=>r.json());
const CURATED = [
  'microgravity bone loss',
  'radiation immune response',
  'isoproterenol adrenergic receptor',
  'plant growth spaceflight',
  'oxidative stress microgravity',
  'muscle atrophy unloading'
];

export default function Explore(){
  const router = useRouter();
  const [query,setQuery] = useState('');
  const [mode,setMode] = useState('auto');
  const [alpha,setAlpha] = useState(0.65); // hybrid fusion weight
  const [recent,setRecent] = useState([]); // localStorage persisted
  const { data: topics, isLoading: topicsLoading } = useSWR('/api/topics', fetcher);
  const { data: focusKw } = useSWR('/api/focusKeywords', fetcher);
  const { data: overview } = useSWR('/api/admin/overview', fetcher);

  // Load recent from localStorage
  useEffect(()=>{
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('recentQueries');
      if (raw) setRecent(JSON.parse(raw).slice(0,8));
    } catch {}
  }, []);

  const persistRecent = useCallback((q)=>{
    if (!q) return;
    setRecent(prev => {
      const next = [q, ...prev.filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);
      try { localStorage.setItem('recentQueries', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    persistRecent(q);
    const params = new URLSearchParams();
    params.set('q', q);
    if (mode !== 'auto') params.set('mode', mode);
    if (mode === 'hybrid') params.set('alpha', String(alpha));
    router.push(`/results?${params.toString()}`);
  };

  const quickGo = (q) => {
    persistRecent(q);
    const params = new URLSearchParams();
    params.set('q', q);
    if (mode !== 'auto') params.set('mode', mode);
    if (mode === 'hybrid') params.set('alpha', String(alpha));
    router.push(`/results?${params.toString()}`);
  };

  const randomTopic = () => {
    if (!topics || !topics.length) return;
    const t = topics[Math.floor(Math.random()*topics.length)];
    const baseQ = (t.topicLabel || `cluster ${t.topic}`).toLowerCase();
    const params = new URLSearchParams();
    params.set('q', baseQ);
    params.set('topic', t.topic);
    if (mode !== 'auto') params.set('mode', mode);
    if (mode === 'hybrid') params.set('alpha', String(alpha));
    router.push(`/results?${params.toString()}`);
  };

  const keywordSuggestions = useMemo(()=>{
    if (!focusKw) return [];
    return focusKw.slice(0,24); // keep it compact
  }, [focusKw]);

  return (
    <div className="min-h-[calc(100vh-4rem)] px-6 md:px-10 py-10 max-w-7xl mx-auto flex flex-col gap-10">
      <header className="space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Explore Publications</h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-3xl text-sm md:text-base leading-relaxed">
          Build semantic or hybrid queries, jump into topic clusters, or reuse recent searches. Choose a mode (Semantic / Text / Hybrid) before launching results. Hybrid blends vector + lexical scores; Text uses regex tokens.
        </p>
        {overview && (
          <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
            <StatBadge label="Total" value={overview.totalPublications} />
            <StatBadge label="Embeddings %" value={overview.embeddingCoverage+ '%'} />
            <StatBadge label="Summaries %" value={overview.summaryCoverage + '%'} />
            {overview.enhanced && <StatBadge label="Enhanced %" value={overview.enhanced.enhancedSummaryCoverage + '%'} />}
          </div>
        )}
      </header>
      <section className="space-y-6">
        <form onSubmit={submit} className="flex flex-col md:flex-row gap-4 md:items-center">
          <div className="flex-1 relative">
            <input
              value={query}
              onChange={e=>setQuery(e.target.value)}
              placeholder="e.g. synergistic microgravity radiation DNA damage"
              className="input-base w-full pr-28 dark:placeholder-slate-500"
            />
            <div className="absolute top-1/2 -translate-y-1/2 right-2 flex items-center gap-1">
              <select value={mode} onChange={e=>setMode(e.target.value)} className="text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800/70 px-2 py-1 text-slate-700 dark:text-slate-200">
                <option value="auto">Semantic</option>
                <option value="text">Text</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Search</button>
            {query && <button type="button" onClick={()=>setQuery('')} className="btn-secondary">Clear</button>}
          </div>
        </form>
        {mode === 'hybrid' && (
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <label className="font-medium">Alpha ({alpha})</label>
            <input type="range" min={0} max={1} step={0.05} value={alpha} onChange={e=>setAlpha(parseFloat(e.target.value))} className="w-60" />
            <span className="text-[10px] uppercase tracking-wide">Vector {Math.round(alpha*100)}% / Lex {Math.round((1-alpha)*100)}%</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2 items-center text-xs">
          <span className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Examples:</span>
          {CURATED.map(c => (
            <button key={c} onClick={()=>quickGo(c)} className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/70 transition text-xs">
              {c}
            </button>
          ))}
          <button type="button" onClick={randomTopic} disabled={!topics || !topics.length} className="px-2 py-1 rounded-md bg-space-600 text-white text-xs hover:bg-space-500 disabled:opacity-40">Random Topic</button>
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">Recent Searches</h2>
        {recent.length === 0 && (<p className="text-sm text-slate-500 dark:text-slate-400">No recent queries yet.</p>)}
        {recent.length > 0 && (
          <div className="max-h-28 overflow-y-auto pr-1 flex flex-wrap content-start gap-2 border border-slate-200 dark:border-slate-700 rounded-md p-2 bg-white dark:bg-slate-900/40">
            {recent.map(r => (
              <button key={r} onClick={()=>quickGo(r)} className="px-2 py-1 rounded bg-space-50 dark:bg-slate-800/70 border border-space-200/60 dark:border-slate-700 text-space-700 dark:text-space-200 text-xs hover:bg-space-100 dark:hover:bg-slate-700/70 truncate max-w-[180px]">
                {r}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">Top Topics</h2>
        {topicsLoading && (
          <div className="flex gap-2">
            {Array.from({length:5}).map((_,i)=>(<span key={i} className="h-7 w-20 rounded-md bg-slate-200 dark:bg-slate-700 animate-pulse" />))}
          </div>
        )}
        {topics && topics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {topics.slice(0,10).map(t => (
              <button
                key={t.topic}
                onClick={()=>{
                  // Use topic label as query base but also pass topic param
                  const baseQ = (t.topicLabel || `cluster ${t.topic}`).toLowerCase();
                  const params = new URLSearchParams();
                  params.set('q', baseQ);
                  params.set('topic', t.topic);
                  if (mode !== 'auto') params.set('mode', mode);
                  router.push(`/results?${params.toString()}`);
                }}
                title={t.topicLabel || 'Cluster'}
                className="group px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800/70 hover:bg-space-50 dark:hover:bg-slate-700/70 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <span className="max-w-[140px] truncate">{t.topicLabel || `Cluster ${t.topic}`}</span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">{t.count}</span>
              </button>
            ))}
          </div>
        )}
        {topics && topics.length === 0 && !topicsLoading && (
          <p className="text-sm text-slate-500 dark:text-slate-400">No topics available.</p>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Focus Keywords</h2>
        {!keywordSuggestions.length && <p className="text-sm text-slate-500 dark:text-slate-400">No focus keywords yet.</p>}
        {keywordSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {keywordSuggestions.map(k => (
              <button key={k.keyword || k} onClick={()=>quickGo(k.keyword || k)} className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/70 text-xs">
                {(k.keyword || k)}
                {k.count && <span className="ml-1 text-[10px] text-slate-400 dark:text-slate-500">{k.count}</span>}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="space-y-3 mt-auto pb-8">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Mode Guidance</h2>
        <ul className="text-sm text-slate-600 dark:text-slate-400 list-disc ml-5 space-y-1">
          <li><strong>Semantic:</strong> Uses precomputed (or fallback) embeddings; ranks by cosine similarity.</li>
          <li><strong>Hybrid:</strong> Blends lexical token coverage with vector similarity (weight adjustable in results page).</li>
          <li><strong>Text:</strong> Regex/AND token match with relaxation to OR when strict returns empty.</li>
        </ul>
        <p className="text-[11px] text-slate-500 dark:text-slate-500/70">Enhanced summaries & focus keywords are being backfilled; coverage: {overview?.enhanced?.enhancedSummaryCoverage ?? 0}%.</p>
      </section>
    </div>
  );
}

function StatBadge({ label, value }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300">
      <span className="uppercase tracking-wide">{label}</span>
      <span className="text-slate-900 dark:text-slate-100 font-semibold">{value}</span>
    </span>
  );
}
