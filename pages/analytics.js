import useSWR from 'swr';
import { useEffect, useRef } from 'react';

const fetcher = (u)=>fetch(u).then(r=>r.json());

export default function Analytics(){
  const { data, error } = useSWR('/api/analytics/overview', fetcher, { refreshInterval: 15000 });
  const graphRef = useRef(null);
  const { data: graph } = useSWR('/api/graph', fetcher);

  useEffect(()=>{
    if (!graph || !graphRef.current) return;
    // Simple force layout (lightweight custom)
    import('d3-force').then(d3=>{
      const width = 800, height = 500;
      const canvas = graphRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = width; canvas.height = height;
      const nodes = graph.nodes.map(n=>({...n}));
      const links = graph.edges.map(e=>({...e}));
      const sim = d3.forceSimulation(nodes)
        .force('charge', d3.forceManyBody().strength(-40))
        .force('center', d3.forceCenter(width/2, height/2))
        .force('link', d3.forceLink(links).id(d=>d.id).distance(120))
        .on('tick', ()=>{
          ctx.clearRect(0,0,width,height);
          ctx.strokeStyle='#999';
            links.forEach(l=>{ ctx.globalAlpha=Math.min(1,l.weight/6); ctx.beginPath(); ctx.moveTo(l.source.x,l.source.y); ctx.lineTo(l.target.x,l.target.y); ctx.stroke(); });
          nodes.forEach(n=>{ ctx.globalAlpha=1; ctx.beginPath(); ctx.fillStyle='#2563eb'; const r = 4 + Math.log(1+n.count); ctx.arc(n.x,n.y,r,0,Math.PI*2); ctx.fill(); });
        });
      return ()=>sim.stop();
    });
  }, [graph]);

  if (error) return <div className='p-6 text-red-600'>Error loading analytics</div>;
  if (!data) return <div className='p-6'>Loading analytics...</div>;
  const yearly = data.yearly || [];
  const topTerms = data.topTerms || [];
  return (
    <div className='p-8 space-y-10'>
      <h1 className='text-2xl font-bold'>Analytics</h1>
      <section>
        <h2 className='font-semibold mb-2'>Publications per Year</h2>
        <div className='overflow-x-auto'>
          <svg width={650} height={250}>
            {yearly.map((y,i)=>{
              const max = Math.max(...yearly.map(r=>r.count),1);
              const barH = (y.count/max)*180;
              return <g key={y._id} transform={`translate(${i*30+40},0)`}>
                <rect x={0} y={200-barH} width={20} height={barH} fill='#0ea5e9' />
                <text x={10} y={200-barH-4} fontSize='10' textAnchor='middle'>{y.count}</text>
                <text x={10} y={215} fontSize='10' textAnchor='middle' transform={`rotate(45 ${10} 215)`}>{y._id}</text>
              </g>;
            })}
          </svg>
        </div>
      </section>
      <section>
        <h2 className='font-semibold mb-2'>Top Terms (Titles)</h2>
        <div className='flex flex-wrap gap-2'>
          {topTerms.map(t=> <span key={t.term} className='px-2 py-1 bg-slate-200 rounded text-sm'>{t.term} <span className='text-xs text-slate-600'>{t.count}</span></span>)}
        </div>
      </section>
      <section>
        <h2 className='font-semibold mb-2'>Concept Co-occurrence Graph</h2>
        <p className='text-xs text-slate-600 mb-2'>Generated from titles (build with: <code>node backend/scripts/buildGraph.js</code>)</p>
        <canvas ref={graphRef} className='border rounded shadow w-full max-w-[800px] h-[500px]' />
      </section>
    </div>
  );
}
