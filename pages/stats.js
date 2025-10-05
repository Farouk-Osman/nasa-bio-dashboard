import useSWR from 'swr';
const fetcher = url => fetch(url).then(r=>r.json());

export default function Stats(){
  const { data, error } = useSWR('/api/admin/overview', fetcher);
  
  if (error) return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="card p-6 border-red-200 dark:border-red-800">
        <p className="text-red-600 dark:text-red-400">⚠️ Failed to load statistics</p>
      </div>
    </div>
  );
  
  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-slate-100">Dataset Statistics</h1>
        <p className="text-slate-600 dark:text-slate-400">Comprehensive overview of publications, embeddings, and quality metrics</p>
      </header>
      
      {!data && (
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-20 mb-2" />
              <div className="h-6 bg-slate-300 dark:bg-slate-600 rounded w-16" />
            </div>
          ))}
        </div>
      )}
      
      {data && (
        <>
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Core Metrics</h2>
            <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-5">
              {[
                ['Total Publications', data.totalPublications, '📚'],
                ['Topic Clusters', data.clusters, '🗂️'],
                ['Avg Summary Length', data.avgSummaryLength, '📝'],
                ['Embeddings Coverage', `${data.embeddingCoverage}%`, '🧠'],
                ['Summaries Coverage', `${data.summaryCoverage}%`, '✍️']
              ].map(([k, v, icon]) => (
                <div key={k} className="card p-5 flex flex-col gap-2 hover:shadow-lg transition-all group">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400 font-medium">{k}</span>
                    <span className="text-xl" aria-hidden="true">{icon}</span>
                  </div>
                  <span className="text-2xl font-bold text-space-700 dark:text-space-300 tabular-nums">{v ?? '—'}</span>
                  <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-space-400 to-space-600 rounded-full transition-all duration-500 group-hover:w-full" style={{ width: typeof v === 'string' && v.includes('%') ? v : '100%' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {data.enhanced && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Enhanced Features</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Enhanced Summaries', `${data.enhanced.enhancedSummaryCoverage}%`, 'AI-generated detailed summaries', '✨'],
                  ['Focus Keywords', `${data.enhanced.focusKeywordsCoverage}%`, 'Extracted key terms & entities', '🔑'],
                  ['Quality Score', `${Math.round((data.embeddingCoverage + data.summaryCoverage) / 2)}%`, 'Overall data quality index', '⭐']
                ].map(([k, v, desc, icon]) => (
                  <div key={k} className="card p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl" aria-hidden="true">{icon}</span>
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-800 dark:text-slate-100">{k}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-space-600 dark:text-space-400 tabular-nums">{v}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Quality Insights</h2>
            <div className="card p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium text-slate-700 dark:text-slate-200 mb-2">Embedding Providers</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-green-500" />
                      <span className="text-slate-600 dark:text-slate-400">OpenAI (Best quality)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-500" />
                      <span className="text-slate-600 dark:text-slate-400">HuggingFace (Good quality)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-yellow-500" />
                      <span className="text-slate-600 dark:text-slate-400">Local (Moderate quality)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-red-500" />
                      <span className="text-slate-600 dark:text-slate-400">Hash (Fallback only)</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-medium text-slate-700 dark:text-slate-200 mb-2">Recommendations</h3>
                  <ul className="list-disc ml-5 text-sm text-slate-600 dark:text-slate-400 space-y-1">
                    <li>Re-embed hash vectors using semantic models for better search</li>
                    <li>Run enhanced summary generation on remaining publications</li>
                    <li>Increase topic clusters if dataset grows significantly</li>
                    <li>Monitor embedding quality scores regularly</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
