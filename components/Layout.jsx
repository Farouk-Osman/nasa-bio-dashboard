import NavBar from './NavBar';
import dynamic from 'next/dynamic';

// Dynamically import breadcrumbs to avoid SSR issues with router until hydration
const Breadcrumbs = dynamic(()=>import('./Breadcrumbs'), { ssr: false });

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors">
      <NavBar />
      <Breadcrumbs />
      <main className="flex-1">{children}</main>
    </div>
  );
}
