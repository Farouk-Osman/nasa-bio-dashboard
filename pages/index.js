import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import useSWR from 'swr';

const fetcher = url => fetch(url).then(r=>r.json());

export default function Home(){
  const [query,setQuery] = useState('');
  const router = useRouter();
  const { data: overview, error } = useSWR('/api/admin/overview', fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 60000 // Cache for 1 minute
  });

  const handleSearch = useCallback((e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/results?q=${encodeURIComponent(trimmed)}`);
  }, [query, router]);

  const handleExample = useCallback(() => {
    const example = 'radiation immune response';
    setQuery(example);
    router.push(`/results?q=${encodeURIComponent(example)}`);
  }, [router]);

  return (
    <>
      <Head>
        <title>NASA Bioscience Explorer - Semantic Search for Space Life Sciences</title>
        <meta name="description" content="Explore NASA bioscience publications with semantic search, topic clustering, and AI-powered summaries. Advanced hybrid search for space life sciences research." />
        <meta name="keywords" content="NASA, bioscience, semantic search, space biology, microgravity, radiation biology" />
        <meta property="og:title" content="NASA Bioscience Explorer" />
        <meta property="og:description" content="Semantic exploration interface for space life sciences research" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <div className="min-h-screen flex flex-col relative overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="absolute inset-0 pointer-events-none select-none" aria-hidden>
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-space-400/30 dark:bg-space-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-[30rem] h-[30rem] bg-space-600/20 dark:bg-space-500/20 rounded-full blur-3xl" />
      </div>
      <header className="relative z-10 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-space-500 to-space-700 flex items-center justify-center text-white font-bold shadow">🚀</div>
          <h1 className="text-xl font-semibold tracking-tight text-space-800 dark:text-space-300">NASA Bioscience Explorer</h1>
        </div>
        <nav className="hidden md:flex gap-6 text-sm text-space-800/80 dark:text-space-200/70">
          <a href="#features" className="hover:text-space-800 dark:hover:text-space-200">Features</a>
          <a href="/results?q=microgravity" className="hover:text-space-800 dark:hover:text-space-200">Explore</a>
          <a href="https://www.nasa.gov" target="_blank" rel="noreferrer" className="hover:text-space-800 dark:hover:text-space-200">NASA</a>
        </nav>
      </header>
      <main className="relative z-10 flex-1 px-6 md:px-14 py-10 flex flex-col">
        <section className="max-w-4xl">
          <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mb-6 text-gradient dark:bg-clip-text dark:text-transparent dark:bg-[linear-gradient(90deg,#60a5fa,#2563eb,#1e3a8a)]">
            Search, Cluster & Understand NASA Bioscience Literature
          </h2>
          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mb-8">
            A semantic exploration interface for space life sciences: hybrid search, topic clustering, summaries & entity insights.
          </p>
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 md:items-center mb-10">
            <input
              type="text"
              className="input-base md:w-[480px]"
              placeholder="e.g. microgravity bone density adaptation"
              value={query}
              onChange={e=>setQuery(e.target.value)}
            />
            <div className="flex gap-3">
              <button className="btn-primary" type="submit">Search</button>
              <button type="button" onClick={handleExample} className="btn-secondary">Try an Example</button>
            </div>
          </form>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-14">
            <StatCard label="Publications" value={overview?.totalPublications ?? '—'} />
            <StatCard label="Clusters" value={overview?.clusters ?? '—'} />
            <StatCard label="Avg Summary Len" value={overview?.avgSummaryLength ?? '—'} />
            <StatCard label="With Embeddings" value={typeof overview?.embeddingCoverage === 'number' ? `${overview.embeddingCoverage}%` : '—'} />
          </div>
        </section>
        <section id="features" className="max-w-5xl mb-20">
          <h3 className="text-2xl font-semibold mb-6 text-slate-800 dark:text-slate-100">Core Capabilities</h3>
          <div className="grid gap-6 md:grid-cols-3">
            <Feature title="Hybrid Search" desc="Blend semantic vector relevance with lexical precision & adjustable weighting." icon="🧠" />
            <Feature title="Topic Clustering" desc="KMeans grouping over embeddings to surface thematic structure." icon="🗂️" />
            <Feature title="Summaries" desc="Model or fallback generated digests for rapid triage of papers." icon="📝" />
            <Feature title="Entities" desc="Extracted categories provide filtering and graph insights." icon="🧬" />
            <Feature title="Reranking" desc="Heuristic (future cross-encoder) refinement for top results." icon="⚖️" />
            <Feature title="Provenance" desc="Badges show embedding & summary source for transparency." icon="🔍" />
          </div>
        </section>
        <footer className="mt-auto py-10 text-xs text-slate-500 dark:text-slate-500/70">
          <p>Prototype for research exploration • Data model & embeddings may be provisional.</p>
        </footer>
      </main>
    </div>
    </>
  );
}

function StatCard({ label, value }){
  return (
    <div className="card p-4 flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-xl font-semibold text-space-700 dark:text-space-300 tabular-nums">{value}</span>
    </div>
  );
}

function Feature({ title, desc, icon }){
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="text-2xl" aria-hidden>{icon}</div>
      <h4 className="font-semibold text-space-800 dark:text-space-200">{title}</h4>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}
