import useSWR from 'swr';
const fetcher = (u) => fetch(u).then(r=>r.json());

export default function IndexingAdmin() {
  const { data, error, mutate } = useSWR('/api/admin/stats', fetcher, { refreshInterval: 5000 });
  if (error) return <div className="p-6 text-red-600">Error loading stats</div>;
  if (!data) return <div className="p-6">Loading...</div>;
  const { total, withSummary, withEmbedding, missingEmbedding } = data;
  return (
    <div className="p-8 space-y-6">
      <h1 className="text-2xl font-bold">Indexing Status</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total" value={total} />
        <Stat label="With Summary" value={`${withSummary} (${percent(withSummary,total)}%)`} />
        <Stat label="With Embedding" value={`${withEmbedding} (${percent(withEmbedding,total)}%)`} />
        <Stat label="Missing Embedding" value={missingEmbedding} />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Actions (run in terminal)</h2>
        <ul className="list-disc ml-6 text-sm">
          <li><code>npm run summarize -- --mode=title --limit=100</code></li>
          <li><code>npm run summarize -- --mode=summary --limit=50 --skipExisting</code></li>
          <li><code>npm run embed</code> (after summaries)</li>
        </ul>
      </div>
      <button onClick={()=>mutate()} className="px-4 py-2 bg-blue-600 text-white rounded">Refresh</button>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="border rounded p-4 bg-white shadow flex flex-col">
      <span className="text-xs uppercase text-gray-500">{label}</span>
      <span className="text-lg font-semibold">{value}</span>
    </div>
  );
}

function percent(part, total) {
  if (!total) return 0;
  return ((part/total)*100).toFixed(1);
}
