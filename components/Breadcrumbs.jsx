import { useRouter } from 'next/router';
import Link from 'next/link';
import { useMemo } from 'react';

// Simple breadcrumbs derived from pathname + optional query context (q)
export default function Breadcrumbs(){
  const router = useRouter();
  const { pathname, query } = router;

  const labelMap = {
    results: 'Results',
    stats: 'Statistics'
  };
  const parts = useMemo(()=>{
    const raw = pathname.split('/').filter(Boolean);
    if (raw.length === 0) return [{ label: 'Home', href: '/' }];
    const acc = [{ label: 'Home', href: '/' }];
    raw.forEach((segment, idx) => {
      const href = '/' + raw.slice(0, idx+1).join('/');
      const cleaned = decodeURIComponent(segment.replace(/[-_]/g,' '));
      acc.push({ label: labelMap[segment] || cleaned.charAt(0).toUpperCase() + cleaned.slice(1), href });
    });
    return acc;
  }, [pathname]);

  const queryContext = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : null;

  return (
  <nav aria-label="Breadcrumb" className="px-4 sm:px-6 lg:px-8 py-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 overflow-x-auto">
      {parts.map((p,i) => {
        const last = i === parts.length - 1;
        return (
          <span key={p.href} className="flex items-center gap-2">
            {!last ? (
              <Link href={p.href} className="hover:text-space-600 dark:hover:text-space-300 transition-colors">
                {p.label}
              </Link>
            ) : (
              <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1">
                {p.label}
                {queryContext && p.href.startsWith('/results') && (
                  <span className="rounded bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    {queryContext}
                  </span>
                )}
              </span>
            )}
            {!last && <span className="text-slate-300 dark:text-slate-600">/</span>}
          </span>
        );
      })}
    </nav>
  );
}
