import React, { useState, useRef } from 'react';
import { fetchFile } from '@ffmpeg/util';
import JSZip from 'jszip';
import {
  Scissors,
  Download,
  Share2,
  Loader2,
  Archive,
  AlertCircle,
  Film,
} from 'lucide-react';
import { getFFmpeg } from '../utils/ffmpegClient';
import {
  formatBytes,
  formatDuration,
  getVideoMetadata,
  triggerDownload,
  shareToWhatsApp,
} from '../utils/helpers';

export default function StatusSplitter() {
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState(null);
  const [parts, setParts] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const totalParts = meta ? Math.max(1, Math.ceil(meta.duration / 30)) : 0;

  const handleFileSelect = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError('');
    setParts([]);

    try {
      const videoMeta = await getVideoMetadata(selected);
      setFile(selected);
      setMeta(videoMeta);
      if (videoMeta.duration <= 30) {
        setError('This video is already 30 seconds or shorter. No splitting needed!');
      }
    } catch {
      setError('Could not load this video file.');
    }
  };

  const handleSplit = async () => {
    if (!file || !meta) return;
    setProcessing(true);
    setError('');
    setParts([]);
    setStatusText('Loading splitter engine...');

    try {
      const ffmpeg = await getFFmpeg();
      const ext = file.name.split('.').pop() || 'mp4';
      const inputName = `split_src_${Date.now()}.${ext}`;

      setStatusText('Reading video...');
      await ffmpeg.writeFile(inputName, await fetchFile(file));

      const generated = [];
      for (let i = 0; i < totalParts; i++) {
        const startSec = i * 30;
        const partNumber = i + 1;
        const outName = `Part_${partNumber}.mp4`;
        setStatusText(`Creating Part ${partNumber} of ${totalParts}...`);

        try {
          await ffmpeg.exec([
            '-ss',
            String(startSec),
            '-t',
            '30',
            '-i',
            inputName,
            '-c',
            'copy',
            '-avoid_negative_ts',
            '1',
            outName,
          ]);
        } catch {
          await ffmpeg.exec([
            '-ss',
            String(startSec),
            '-t',
            '30',
            '-i',
            inputName,
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-crf',
            '25',
            '-c:a',
            'aac',
            outName,
          ]);
        }

        const data = await ffmpeg.readFile(outName);
        const blob = new Blob([data.buffer], { type: 'video/mp4' });
        await ffmpeg.deleteFile(outName).catch(() => {});

        generated.push({
          partNumber,
          filename: outName,
          blob,
          size: blob.size,
          range: `${formatDuration(startSec)} – ${formatDuration(Math.min(meta.duration, startSec + 30))}`,
        });
      }

      await ffmpeg.deleteFile(inputName).catch(() => {});
      setParts(generated);
      setStatusText('All parts ready!');
    } catch (err) {
      console.error(err);
      setError('Failed to split video. Ensure the file is a valid MP4/MOV video.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (!parts.length) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      parts.forEach((p) => {
        zip.file(p.filename, p.blob);
      });
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      triggerDownload(zipBlob, `${baseName}_WhatsApp_Status_Parts.zip`);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <div
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-wa-emerald/50 bg-wa-emerald/5 p-8 text-center transition hover:border-wa-emerald hover:bg-wa-emerald/10"
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-wa-emerald text-white shadow-md">
            <Scissors className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold">Select Long Video for Status</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Automatically cuts into exact 30-second WhatsApp Status clips
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-wa-borderDark dark:bg-wa-cardDark">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{file.name}</p>
              {meta && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Duration: <strong className="text-slate-800 dark:text-slate-200">{formatDuration(meta.duration)}</strong> •{' '}
                  {formatBytes(file.size)}
                </p>
              )}
            </div>
            <button
              disabled={processing}
              onClick={() => {
                setFile(null);
                setMeta(null);
                setParts([]);
                setError('');
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Change
            </button>
          </div>

          {meta && meta.duration > 30 && !parts.length && (
            <div className="mt-4 rounded-xl bg-wa-emerald/10 p-3 text-center">
              <p className="text-xs font-semibold text-wa-emerald">
                Will be split into <strong>{totalParts} parts</strong> of 30 seconds each
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {file && meta && meta.duration > 30 && !parts.length && (
        <button
          disabled={processing}
          onClick={handleSplit}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-wa-dark disabled:opacity-60"
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {statusText}
            </>
          ) : (
            <>
              <Scissors className="h-4 w-4" />
              Split into {totalParts} Status Clips
            </>
          )}
        </button>
      )}

      {parts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Ready Clips ({parts.length})</h3>
            <button
              onClick={handleDownloadAllZip}
              disabled={zipping}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-wa-emerald dark:hover:bg-wa-dark"
            >
              <Archive className="h-3.5 w-3.5" />
              {zipping ? 'Zipping...' : 'Download All (ZIP)'}
            </button>
          </div>

          <div className="space-y-2.5">
            {parts.map((part) => (
              <div
                key={part.partNumber}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-wa-borderDark dark:bg-wa-cardDark"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-wa-emerald/15 font-bold text-wa-emerald">
                    <Film className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{part.filename}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {part.range} • {formatBytes(part.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => triggerDownload(part.blob, part.filename)}
                    title="Download"
                    className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() =>
                      shareToWhatsApp(
                        part.blob,
                        part.filename,
                        `WhatsApp Status Part ${part.partNumber}/${parts.length}`
                      )
                    }
                    className="flex items-center gap-1 rounded-lg bg-wa-emerald px-3 py-2 text-xs font-bold text-white hover:bg-wa-dark"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Status
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
