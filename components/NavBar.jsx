import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';

export default function NavBar(){
  const router = useRouter();
  const [open,setOpen] = useState(false);
  const [qLocal,setQLocal] = useState('');
  const [scrolled,setScrolled] = useState(false);
  const [theme,setTheme] = useState(null); // null until mounted
  // We removed dynamic featured/topics/last query links per request

  // Sync query input with route
  useEffect(()=>{
    const currentQ = typeof router.query.q === 'string' ? router.query.q : '';
    setQLocal(currentQ);
    // no persistence needed for simplified nav
  }, [router.query.q]);

  // Scroll listener for compact mode
  useEffect(()=>{
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Theme initialization
  useEffect(()=>{
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = stored || (prefersDark ? 'dark' : 'light');
    setTheme(initial);
    document.documentElement.classList.toggle('dark', initial === 'dark');
  }, []);

  // Keyboard shortcut (T) to toggle theme (ignores if typing in input/textarea)
  useEffect(()=>{
    const handler = (e) => {
      if (e.key.toLowerCase() === 't') {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
        toggleTheme();
      }
    };
    window.addEventListener('keydown', handler);
    return ()=> window.removeEventListener('keydown', handler);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        localStorage.setItem('theme', next);
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return next;
    });
  };

  const submitQuick = (e) => {
    e.preventDefault();
    if (!qLocal.trim()) return;
    router.push(`/results?q=${encodeURIComponent(qLocal.trim())}`);
    setOpen(false);
  };

  const links = [
    { href: '/', label: 'Home' },
    { href: '/explore', label: 'Explore' },
    { href: '/stats', label: 'Stats' }
  ];

  const baseNav = 'w-full backdrop-blur supports-backdrop-blur:bg-white/70 dark:supports-backdrop-blur:bg-slate-900/70 border-b border-slate-200/70 dark:border-slate-700/70 shadow-sm sticky top-0 z-50 transition-[height,background-color,backdrop-filter]';
  const heightCls = scrolled ? 'h-14' : 'h-16';
  const bgCls = 'bg-white/85 dark:bg-slate-900/85';

  return (
    <nav className={`${baseNav} ${bgCls}`}>      
      <div className="relative after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-space-400/40 dark:after:via-space-500/40 after:to-transparent" />
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 transition-[height,padding] ${heightCls}`}>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link href="/" className="flex items-center gap-2 font-semibold text-space-700 dark:text-space-300 group">
            <span className={`rounded-lg bg-gradient-to-br from-space-500 to-space-700 flex items-center justify-center text-white text-sm shadow-sm ring-1 ring-inset ring-white/30 group-hover:scale-105 transition-transform ${scrolled ? 'h-8 w-8' : 'h-9 w-9'}`}>🚀</span>
            <span className="hidden md:inline tracking-tight">Bioscience Explorer</span>
          </Link>
        </div>
        <div className="hidden md:flex items-center gap-1 text-sm font-medium h-full flex-wrap">
          {links.map(l => {
            const active = router.asPath.startsWith(l.href.split('?')[0]);
            return (
              <Link key={l.href} href={l.href} title={l.label} className={`relative max-w-[140px] truncate px-3 py-2 rounded-md transition-colors ${active ? 'text-space-700 dark:text-space-200 bg-space-50 dark:bg-slate-800/70 shadow-inner' : 'text-slate-600 dark:text-slate-300 hover:text-space-700 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}>
                {l.label}
              </Link>
            );
          })}
          <a href="https://www.nasa.gov" target="_blank" rel="noreferrer" className="px-3 py-2 rounded-md text-slate-600 dark:text-slate-300 hover:text-space-700 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60">NASA ↗</a>
        </div>
        <form onSubmit={submitQuick} className="hidden lg:flex items-center gap-2 ml-auto">
          <div className="relative">
            <input
              value={qLocal}
              onChange={e=>setQLocal(e.target.value)}
              placeholder="Quick search..."
              className="peer w-64 rounded-md border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-800/70 dark:text-slate-100 px-3 py-2 text-sm shadow-sm focus:border-space-500 focus:ring-2 focus:ring-space-400 outline-none transition"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs">↵</span>
          </div>
          <button type="submit" className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-space-600 hover:bg-space-500 text-white text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-space-400">Search</button>
        </form>
        {/* Theme toggle */}
        <div className="relative group ml-auto lg:ml-0">
          <button
            onClick={toggleTheme}
            className="inline-flex items-center justify-center h-10 w-10 rounded-md border border-slate-300 dark:border-slate-600 bg-white/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-200 shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-space-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 transition-all duration-200"
            aria-label="Toggle dark mode (T)"
          >
            <span className="transition-transform duration-300 ease-out group-active:scale-90">
              {theme === 'dark' ? '🌙' : '☀️'}
            </span>
          </button>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-1 rounded-md text-[10px] font-medium bg-slate-800 text-slate-100 dark:bg-slate-200 dark:text-slate-900 shadow z-50">
            Theme: {theme === 'dark' ? 'Dark' : 'Light'} (T)
          </div>
        </div>
        <button onClick={()=>setOpen(o=>!o)} className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 shadow-sm ml-2">
          <span className="sr-only">Menu</span>
          {open ? '✕' : '☰'}
        </button>
      </div>
      {open && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 backdrop-blur">
          <div className="px-4 py-4 flex flex-col gap-3 text-sm">
            <form onSubmit={submitQuick} className="flex gap-2">
              <input value={qLocal} onChange={e=>setQLocal(e.target.value)} placeholder="Search..." className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-space-500 focus:ring-2 focus:ring-space-400 outline-none" />
              <button className="px-3 py-2 rounded-md bg-space-600 text-white text-sm">Go</button>
            </form>
            <div className="h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700 to-transparent" />
            {links.map(l => {
              const active = router.asPath.startsWith(l.href.split('?')[0]);
              return (
                <Link key={l.href} href={l.href} onClick={()=>setOpen(false)} className={`px-3 py-2 rounded-md max-w-full truncate ${active ? 'bg-space-50 dark:bg-slate-800 text-space-700 dark:text-space-200 font-medium shadow-inner' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}>{l.label}</Link>
              );
            })}
            <a href="https://www.nasa.gov" target="_blank" rel="noreferrer" className="px-3 py-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60">NASA ↗</a>
            <button onClick={toggleTheme} className="mt-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200">{theme === 'dark' ? 'Light Mode ☀️' : 'Dark Mode 🌙'}</button>
          </div>
        </div>
      )}
    </nav>
  );
}
