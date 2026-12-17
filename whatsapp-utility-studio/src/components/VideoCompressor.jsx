import React, { useState, useRef } from 'react';
import { fetchFile } from '@ffmpeg/util';
import {
  Video,
  Upload,
  CheckCircle2,
  Download,
  Share2,
  Loader2,
  Sliders,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { getFFmpeg } from '../utils/ffmpegClient';
import {
  formatBytes,
  formatDuration,
  getVideoMetadata,
  triggerDownload,
  shareToWhatsApp,
} from '../utils/helpers';

const PRESETS = [
  {
    id: 'best',
    name: 'WhatsApp Best Quality',
    badge: '1080p/720p Balanced',
    desc: 'Sharp H.264 video + 128k AAC audio with faststart.',
    crf: '24',
    scale: "scale='min(1920,iw)':-2",
    audioBitrate: '128k',
  },
  {
    id: 'safe16',
    name: 'Under 16 MB Safe Mode',
    badge: '720p Anti-Blur',
    desc: 'Prevents WhatsApp from crushing video quality.',
    crf: '28',
    scale: "scale='min(1280,iw)':-2",
    audioBitrate: '96k',
  },
  {
    id: 'datasaver',
    name: 'Data Saver (480p Fast)',
    badge: 'Fastest & Smallest',
    desc: 'Ideal for mobile data & quick forwarding.',
    crf: '30',
    scale: "scale='min(854,iw)':-2",
    audioBitrate: '64k',
  },
];

export default function VideoCompressor() {
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState(null);
  const [preset, setPreset] = useState(PRESETS[1]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError('');
    setResult(null);
    setProgress(0);

    try {
      const videoMeta = await getVideoMetadata(selected);
      setFile(selected);
      setMeta(videoMeta);
    } catch {
      setError('Unsupported or corrupted video file. Please pick an MP4, MOV, MKV, or WebM.');
    }
  };

  const handleCompress = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(2);
    setStatusText('Loading on-device video engine...');
    setError('');

    try {
      const ffmpeg = await getFFmpeg((pct) => {
        setProgress(pct);
        setStatusText(`Compressing on your device... ${pct}%`);
      });

      const ext = file.name.split('.').pop() || 'mp4';
      const inputName = `input_${Date.now()}.${ext}`;
      const outputName = `compressed_${Date.now()}.mp4`;

      setStatusText('Reading video into memory...');
      await ffmpeg.writeFile(inputName, await fetchFile(file));

      setStatusText('Compressing on your device...');
      const args = [
        '-i',
        inputName,
        '-vf',
        preset.scale,
        '-c:v',
        'libx264',
        '-crf',
        preset.crf,
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        preset.audioBitrate,
        '-movflags',
        '+faststart',
        outputName,
      ];

      await ffmpeg.exec(args);

      const data = await ffmpeg.readFile(outputName);
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      const previewUrl = URL.createObjectURL(blob);

      await ffmpeg.deleteFile(inputName).catch(() => {});
      await ffmpeg.deleteFile(outputName).catch(() => {});

      const cleanBaseName = file.name.replace(/\.[^/.]+$/, '');
      setResult({
        blob,
        url: previewUrl,
        size: blob.size,
        filename: `${cleanBaseName}_WA.mp4`,
      });
      setProgress(100);
      setStatusText('Done!');
    } catch (err) {
      console.error(err);
      setError('Compression failed on this device. Try a shorter video or Data Saver preset.');
    } finally {
      setProcessing(false);
    }
  };

  const savedPercent =
    file && result ? Math.max(0, Math.round(((file.size - result.size) / file.size) * 100)) : 0;

  return (
    <div className="space-y-5">
      {!file ? (
        <div
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-wa-emerald/50 bg-wa-emerald/5 p-8 text-center transition hover:border-wa-emerald hover:bg-wa-emerald/10"
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-wa-emerald text-white shadow-md">
            <Upload className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold">Tap to Select Video</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports MP4, MOV, MKV, WebM • Stays 100% on your phone
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/x-matroska,video/webm,video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-wa-borderDark dark:bg-wa-cardDark">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-wa-emerald/15 text-wa-emerald">
                <Video className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{file.name}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-800">
                    {formatBytes(file.size)}
                  </span>
                  {meta && (
                    <>
                      <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                        {meta.width}×{meta.height}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                        {formatDuration(meta.duration)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              disabled={processing}
              onClick={() => {
                setFile(null);
                setResult(null);
                setMeta(null);
              }}
              className="rounded-lg p-2 text-xs font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
            >
              Change
            </button>
          </div>
        </div>
      )}

      {file && !result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sliders className="h-4 w-4 text-wa-emerald" />
            <span>Choose Compression Mode</span>
          </div>
          <div className="grid gap-2.5">
            {PRESETS.map((item) => {
              const active = preset.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={processing}
                  onClick={() => setPreset(item)}
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-wa-emerald bg-wa-emerald/10 ring-1 ring-wa-emerald'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-wa-borderDark dark:bg-wa-cardDark'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{item.name}</span>
                    <span className="rounded-full bg-wa-emerald/15 px-2.5 py-0.5 text-[11px] font-semibold text-wa-emerald">
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </button>
              );
            })}
          </div>

          {!processing ? (
            <button
              onClick={handleCompress}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-wa-dark active:scale-[0.99]"
            >
              Compress Video Now
            </button>
          ) : (
            <div className="rounded-2xl border border-wa-emerald/30 bg-wa-emerald/5 p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2 text-wa-emerald">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {statusText}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-wa-emerald transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Keep this screen open while your phone processes the video.
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && file && (
        <div className="space-y-4 rounded-2xl border border-wa-emerald/40 bg-white p-4 shadow-sm dark:border-wa-emerald/30 dark:bg-wa-cardDark">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-bold text-wa-emerald">
              <CheckCircle2 className="h-5 w-5" />
              Compression Complete
            </span>
            <span className="rounded-full bg-wa-emerald px-3 py-1 text-xs font-extrabold text-white">
              {savedPercent}% Saved
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Original Size</p>
              <p className="mt-0.5 text-sm font-bold line-through opacity-75">
                {formatBytes(file.size)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-wa-emerald">New Size</p>
              <p className="mt-0.5 text-base font-extrabold text-wa-emerald">
                {formatBytes(result.size)}
              </p>
            </div>
          </div>

          <video
            src={result.url}
            controls
            playsInline
            className="max-h-64 w-full rounded-xl bg-black object-contain"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => triggerDownload(result.blob, result.filename)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              Download Video
            </button>
            <button
              onClick={() => shareToWhatsApp(result.blob, result.filename)}
              className="flex items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3 text-sm font-bold text-white shadow-sm transition hover:bg-wa-dark"
            >
              <Share2 className="h-4 w-4" />
              Share to WhatsApp
            </button>
          </div>

          <button
            onClick={() => setResult(null)}
            className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-slate-500 hover:text-wa-emerald"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try another preset
          </button>
        </div>
      )}
    </div>
  );
}
