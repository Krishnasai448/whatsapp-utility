import React, { useState, useRef, useEffect } from 'react';
import imageCompression from 'browser-image-compression';
import { Image as ImageIcon, Download, Loader2 } from 'lucide-react';
import { formatBytes, triggerDownload } from '../utils/helpers';

const KB_PRESETS = [50, 100, 200];

export default function PhotoCompressor() {
  const [file, setFile] = useState(null);
  const [originalUrl, setOriginalUrl] = useState('');
  const [targetKB, setTargetKB] = useState(100);
  const [compressedBlob, setCompressedBlob] = useState(null);
  const [compressedUrl, setCompressedUrl] = useState('');
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef(null);

  const handleSelect = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setOriginalUrl(URL.createObjectURL(selected));
    setCompressedBlob(null);
  };

  useEffect(() => {
    if (!file) return;
    let cancelled = false;

    async function runCompression() {
      setProcessing(true);
      try {
        const maxSizeMB = Math.max(0.015, (targetKB * 0.94) / 1024);
        const options = {
          maxSizeMB,
          maxWidthOrHeight: targetKB <= 50 ? 1000 : targetKB <= 100 ? 1400 : 1920,
          useWebWorker: true,
          fileType: file.type === 'image/png' ? 'image/jpeg' : file.type,
          initialQuality: 0.85,
        };

        let output = await imageCompression(file, options);

        if (output.size > targetKB * 1024) {
          const imgBitmap = await createImageBitmap(output);
          const canvas = document.createElement('canvas');
          const scale = Math.sqrt((targetKB * 1024) / output.size) * 0.92;
          canvas.width = Math.max(200, Math.round(imgBitmap.width * scale));
          canvas.height = Math.max(200, Math.round(imgBitmap.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(imgBitmap, 0, 0, canvas.width, canvas.height);

          output = await new Promise((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.78)
          );
        }

        if (!cancelled && output) {
          setCompressedBlob(output);
          setCompressedUrl(URL.createObjectURL(output));
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setProcessing(false);
      }
    }

    const timer = setTimeout(runCompression, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [file, targetKB]);

  const handleDownload = () => {
    if (!compressedBlob || !file) return;
    const base = file.name.replace(/\.[^/.]+$/, '');
    triggerDownload(compressedBlob, `${base}_${targetKB}KB.jpg`);
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <div
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-wa-emerald/50 bg-wa-emerald/5 p-8 text-center transition hover:border-wa-emerald hover:bg-wa-emerald/10"
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-wa-emerald text-white shadow-md">
            <ImageIcon className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold">Select Photo / ID / Signature</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            JPG, PNG, WebP • Shrink to exact KB for SSC, UPSC, PAN & Govt Portals
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelect}
            className="hidden"
          />
        </div>
      ) : (
        <>
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-wa-borderDark dark:bg-wa-cardDark">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Target Maximum Size
              </span>
              <button
                onClick={() => setFile(null)}
                className="text-xs font-semibold text-wa-emerald hover:underline"
              >
                Change Photo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {KB_PRESETS.map((kb) => (
                <button
                  key={kb}
                  onClick={() => setTargetKB(kb)}
                  className={`rounded-xl py-2.5 text-xs font-bold transition ${
                    targetKB === kb
                      ? 'bg-wa-emerald text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  Under {kb} KB
                </button>
              ))}
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs font-semibold">
                <span>Custom KB Limit</span>
                <span className="text-wa-emerald">{targetKB} KB</span>
              </div>
              <input
                type="range"
                min="20"
                max="500"
                step="5"
                value={targetKB}
                onChange={(e) => setTargetKB(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-wa-emerald dark:bg-slate-700"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                <span>20 KB (Signature)</span>
                <span>100 KB (Photo)</span>
                <span>500 KB (Doc)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-wa-borderDark dark:bg-wa-cardDark">
              <p className="mb-1.5 text-center text-[11px] font-semibold text-slate-500">
                Original ({formatBytes(file.size)})
              </p>
              <img
                src={originalUrl}
                alt="Original"
                className="h-40 w-full rounded-xl bg-slate-100 object-contain dark:bg-slate-900"
              />
            </div>

            <div className="overflow-hidden rounded-2xl border border-wa-emerald/50 bg-white p-2.5 dark:bg-wa-cardDark">
              <p className="mb-1.5 text-center text-[11px] font-bold text-wa-emerald">
                {processing
                  ? 'Compressing...'
                  : compressedBlob
                  ? `Compressed (${formatBytes(compressedBlob.size)})`
                  : 'Ready'}
              </p>
              {processing ? (
                <div className="flex h-40 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900">
                  <Loader2 className="h-6 w-6 animate-spin text-wa-emerald" />
                </div>
              ) : (
                compressedUrl && (
                  <img
                    src={compressedUrl}
                    alt="Compressed"
                    className="h-40 w-full rounded-xl bg-slate-100 object-contain dark:bg-slate-900"
                  />
                )
              )}
            </div>
          </div>

          {compressedBlob && !processing && (
            <button
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-wa-dark"
            >
              <Download className="h-4 w-4" />
              Download Compressed Photo ({formatBytes(compressedBlob.size)})
            </button>
          )}
        </>
      )}
    </div>
  );
}
