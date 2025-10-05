import { useRouter } from "next/router";
import useSWR from "swr";
import { useState, useEffect, useRef, useMemo } from "react";

const fetcher = (url) => fetch(url).then(r=>r.json());

export default function Results(){
  const router = useRouter();
  const { q } = router.query;
  const [mode,setMode] = useState('auto');
  const [minScore,setMinScore] = useState(0);
  const [alpha,setAlpha] = useState(0.65);
  const [topic,setTopic] = useState(''); // '' = all
  const [rerank,setRerank] = useState(false);
  const [frozen,setFrozen] = useState(false);
  const eventsRef = useRef([]); // timestamps of requests

  // Initialize from query params once router is ready
  useEffect(()=>{
    if (!router.isReady) return;
    const { mode: qm, minScore: qms, alpha: qa, topic: qt, rerank: qr } = router.query;
    if (typeof qm === 'string' && ['auto','text','hybrid'].includes(qm)) setMode(qm);
    if (typeof qms === 'string') {
      const v = parseFloat(qms); if (!Number.isNaN(v)) setMinScore(v);
    }
    if (typeof qa === 'string') {
      const v = parseFloat(qa); if (!Number.isNaN(v)) setAlpha(Math.min(1, Math.max(0, v)));
    }
    if (typeof qt === 'string') setTopic(qt);
    if (qr === '1') setRerank(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  // Build key only when dependencies change, memoized
  const key = useMemo(()=>{
    if (!q || frozen) return null;
    const sp = new URLSearchParams();
    sp.set('query', q);
    sp.set('mode', mode);
    if ((mode==='auto'||mode==='hybrid') && minScore>0) sp.set('minScore', String(minScore));
    if (mode==='hybrid') sp.set('alpha', String(alpha));
    if (topic !== '') sp.set('topic', topic);
    if (rerank) sp.set('rerank','1');
    return `/api/search?${sp.toString()}`;
  }, [q, mode, minScore, alpha, topic, rerank, frozen]);

  const { data, error, isLoading } = useSWR(key, async (url)=>{
    const now = Date.now();
    eventsRef.current.push(now);
    // Keep only last 10 seconds
    eventsRef.current = eventsRef.current.filter(t => now - t < 10000);
    if (eventsRef.current.length > 40) { // >40 calls in 10s => freeze
      console.warn('[results] Too many rapid requests, freezing updates');
      setFrozen(true);
      return [];
    }
    return fetcher(url);
  });
  const { data: topics } = useSWR('/api/topics', fetcher);

  // Provide manual unfreeze button effect (auto unfreeze after 20s)
  useEffect(()=>{
    if (!frozen) return;
    const id = setTimeout(()=> setFrozen(false), 20000);
    return ()=> clearTimeout(id);
  }, [frozen]);

  const highlight = (text) => {
    if (!q) return text;
    try {
      const tokens = q.split(/\s+/).filter(t=>t.length>1);
      if (!tokens.length) return text;
      const pattern = `(${tokens.map(t=>t.replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&')).join('|')})`;
      const regex = new RegExp(pattern, 'gi');
      const parts = text.split(regex);
      return parts.map((part,i)=> {
        if (tokens.some(t => part.toLowerCase() === t.toLowerCase())) {
          return <mark key={i} className="bg-yellow-200 px-0.5">{part}</mark>;
        }
        return part;
      });
    } catch { return text; }
  };

  return (
  <div className="p-10 space-y-6 text-slate-800 dark:text-slate-100">
      <div className="flex flex-col md:flex-row md:items-end gap-4 justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Results for "{q}"</h2>
          {frozen && <p className="text-xs text-red-500">Request flood detected – auto updates paused (will resume).</p>}
          {data && data.length>0 && <p className="text-xs text-gray-500 dark:text-slate-400">Method: {data[0].method || 'unknown'} ({data.length} items)</p>}
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-sm font-medium">Mode:</label>
          <select value={mode} onChange={e=>{const v=e.target.value; setMode(v); if(v==='hybrid'&&minScore===0) setMinScore(0.15); }} className="border rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">
            <option value="auto">Semantic (auto)</option>
            <option value="text">Text (regex)</option>
            <option value="hybrid">Hybrid</option>
          </select>
          {(mode==='auto'||mode==='hybrid') && (
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Min Score:</label>
              <input type="number" step="0.01" min={0} max={1} value={minScore} onChange={e=>{const v=parseFloat(e.target.value)||0; setMinScore(v); }} className="w-20 border rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200" />
            </div>
          )}
          {mode==='hybrid' && (
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Alpha:</label>
              <input type="number" step="0.05" min={0} max={1} value={alpha} onChange={e=>{const v=Math.min(1,Math.max(0,parseFloat(e.target.value)||0)); setAlpha(v); }} className="w-24 border rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200" />
            </div>
          )}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Topic:</label>
            <select value={topic} onChange={e=> setTopic(e.target.value)} className="border rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">
              <option value="">All</option>
              {topics?.map(t => <option key={t.topic} value={t.topic}>{t.topic} — {t.topicLabel || 'Cluster'} ({t.count})</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Rerank:</label>
            <input type="checkbox" checked={rerank} onChange={e=> setRerank(e.target.checked)} />
          </div>
          {frozen && <button onClick={()=>{ eventsRef.current=[]; setFrozen(false); }} className="text-xs px-2 py-1 border rounded bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600">Unfreeze</button>}
        </div>
      </div>
      {isLoading && !frozen && <p className="text-slate-600 dark:text-slate-400">Loading...</p>}
      {error && <p className="text-red-600">Error loading results</p>}
      <div className="space-y-4">
        {data?.map(pub => (
          <div key={pub._id} className="p-4 border rounded-lg shadow bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-start gap-4">
              <h3 className="font-semibold text-lg flex-1 text-slate-800 dark:text-slate-100">{pub.title}</h3>
              {typeof pub.score === 'number' && (<span className="text-xs bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-400/30 rounded px-2 py-1 font-mono text-slate-700 dark:text-blue-200">{(pub.score*100).toFixed(1)}%</span>)}
            </div>
            <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">{pub.summary}</p>
            {pub.method==='hybrid' && (
              <div className="mt-1 text-[11px] text-gray-500 dark:text-slate-400 flex gap-4 font-mono">
                {typeof pub.vectorScore === 'number' && <span>vec {(pub.vectorScore*100).toFixed(1)}%</span>}
                {typeof pub.lexicalScore === 'number' && <span>lex {(pub.lexicalScore*100).toFixed(1)}%</span>}
              </div>
            )}
            <div className="mt-2 flex items-center justify-between">
              <a href={pub.link} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 underline text-sm">Read More</a>
              <span className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">{pub.method || 'n/a'}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs mt-2">
              {pub.embeddingMeta?.provider && <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-400/30">emb:{pub.embeddingMeta.provider}</span>}
              {Number.isFinite(pub.topic) && <span className="px-2 py-0.5 rounded bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-400/30">topic:{pub.topic}</span>}
              {pub.topicLabel && <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30">{pub.topicLabel}</span>}
              {pub.summaryMeta?.provider && <span className="px-2 py-0.5 rounded bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-400/30">sum:{pub.summaryMeta.provider}</span>}
            </div>
          </div>
        ))}
        {!isLoading && data?.length === 0 && !error && !frozen && (
          <div className="text-sm text-gray-500 dark:text-slate-400 space-y-2">
            <p>No results.</p>
            <ul className="list-disc ml-5">
              <li>جرّب كلمات أقل (مثال: microgravity bone)</li>
              <li>احذف كلمات عامة (effects, on, of)</li>
              <li>بدّل الوضع إلى Semantic (auto) لو مش مفعّل</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
