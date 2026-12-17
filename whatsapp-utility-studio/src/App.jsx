import React, { useState, useEffect } from 'react';
import {
  Video,
  Scissors,
  Image as ImageIcon,
  FileText,
  ArrowLeft,
  ShieldCheck,
  Sun,
  Moon,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import VideoCompressor from './components/VideoCompressor';
import StatusSplitter from './components/StatusSplitter';
import PhotoCompressor from './components/PhotoCompressor';
import PhotoToPdf from './components/PhotoToPdf';

const TOOLS = [
  {
    id: 'compress-video',
    title: 'Smart Video Compressor',
    subtitle: 'Shrink large videos for WhatsApp without losing sharpness',
    badge: 'No Blur',
    icon: Video,
    color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'status-splitter',
    title: '30-Sec Status Splitter',
    subtitle: 'Auto-cut long videos into 30-second clips for WhatsApp Status',
    badge: 'Auto Cut',
    icon: Scissors,
    color: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
  },
  {
    id: 'photo-compressor',
    title: 'Photo & Form Compressor',
    subtitle: 'Shrink images to exact KB limits like 50KB / 100KB / 200KB',
    badge: 'Exact KB',
    icon: ImageIcon,
    color: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'photo-to-pdf',
    title: 'Photo to PDF Converter',
    subtitle: 'Merge multiple ID photos & documents into one clean PDF',
    badge: 'Multi-Page',
    icon: FileText,
    color: 'bg-green-500/15 text-green-600 dark:text-green-400',
  },
];

export default function App() {
  const [activeTool, setActiveTool] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('wa_studio_theme');
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('wa_studio_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('wa_studio_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  const currentToolObj = TOOLS.find((t) => t.id === activeTool);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-slate-50 dark:bg-wa-bgDark">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur dark:border-wa-borderDark dark:bg-wa-cardDark/95">
        <div className="flex items-center justify-between gap-2">
          {activeTool ? (
            <button
              onClick={() => setActiveTool(null)}
              className="flex items-center gap-2 rounded-xl py-1 pr-2 text-sm font-bold text-slate-800 hover:text-wa-emerald dark:text-slate-100"
            >
              <ArrowLeft className="h-5 w-5 text-wa-emerald" />
              <span>{currentToolObj?.title}</span>
            </button>
          ) : (
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-wa-emerald text-white shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </span>
                <h1 className="text-base font-extrabold tracking-tight">
                  WhatsApp Utility Studio
                </h1>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-wa-emerald">
                100% Free & Private • Processed on Your Device
              </p>
            </div>
          )}

          <button
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle theme"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-wa-borderDark dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {installPrompt && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-wa-emerald px-4 py-3 text-white shadow-md">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 shrink-0" />
            <div className="text-xs">
              <p className="font-bold">Install App on Phone</p>
              <p className="opacity-90">Works offline • Instant home screen access</p>
            </div>
          </div>
          <button
            onClick={handleInstallClick}
            className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-wa-dark shadow-sm"
          >
            Install
          </button>
        </div>
      )}

      <main className="flex-1 px-4 py-5">
        {!activeTool ? (
          <div className="space-y-3.5">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  onClick={() => setActiveTool(tool.id)}
                  className="group flex w-full items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-wa-emerald hover:shadow-md dark:border-wa-borderDark dark:bg-wa-cardDark dark:hover:border-wa-emerald"
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105 ${tool.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                        {tool.title}
                      </h2>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {tool.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {tool.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            {activeTool === 'compress-video' && <VideoCompressor />}
            {activeTool === 'status-splitter' && <StatusSplitter />}
            {activeTool === 'photo-compressor' && <PhotoCompressor />}
            {activeTool === 'photo-to-pdf' && <PhotoToPdf />}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 px-4 py-4 text-center dark:border-wa-borderDark">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-wa-emerald" />
          <span>100% Free • No Login • Videos never leave your phone.</span>
        </div>
      </footer>
    </div>
  );
}
