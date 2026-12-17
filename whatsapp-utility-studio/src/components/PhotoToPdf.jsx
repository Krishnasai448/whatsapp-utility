import React, { useState, useRef } from 'react';
import { jsPDF } from 'jspdf';
import {
  FileText,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  Share2,
  Loader2,
} from 'lucide-react';
import { triggerDownload, shareToWhatsApp, formatBytes } from '../utils/helpers';

export default function PhotoToPdf() {
  const [pages, setPages] = useState([]);
  const [orientation, setOrientation] = useState('portrait');
  const [generating, setGenerating] = useState(false);
  const [pdfResult, setPdfResult] = useState(null);
  const inputRef = useRef(null);

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPdfResult(null);

    const newItems = files.map((file, idx) => ({
      id: `${Date.now()}_${idx}_${Math.random()}`,
      file,
      url: URL.createObjectURL(file),
      name: file.name,
    }));

    setPages((prev) => [...prev, ...newItems]);
    e.target.value = '';
  };

  const moveItem = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    setPdfResult(null);
    const updated = [...pages];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    setPages(updated);
  };

  const removeItem = (id) => {
    setPdfResult(null);
    setPages((prev) => prev.filter((item) => item.id !== id));
  };

  const loadImage = (url) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });

  const handleGeneratePdf = async () => {
    if (!pages.length) return;
    setGenerating(true);

    try {
      let doc = null;

      for (let i = 0; i < pages.length; i++) {
        const img = await loadImage(pages[i].url);
        const isLandscape = img.width > img.height;
        const pageOrientation =
          orientation === 'auto' ? (isLandscape ? 'l' : 'p') : 'p';

        if (i === 0) {
          doc = new jsPDF({
            orientation: pageOrientation,
            unit: 'mm',
            format: 'a4',
          });
        } else {
          doc.addPage('a4', pageOrientation);
        }

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 10;
        const maxW = pageWidth - margin * 2;
        const maxH = pageHeight - margin * 2;

        const ratio = Math.min(maxW / img.width, maxH / img.height);
        const renderW = img.width * ratio;
        const renderH = img.height * ratio;
        const x = (pageWidth - renderW) / 2;
        const y = (pageHeight - renderH) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const jpegData = canvas.toDataURL('image/jpeg', 0.88);

        doc.addImage(jpegData, 'JPEG', x, y, renderW, renderH);
      }

      const blob = doc.output('blob');
      setPdfResult({
        blob,
        filename: `Documents_${pages.length}_Pages.pdf`,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-2xl border-2 border-dashed border-wa-emerald/50 bg-wa-emerald/5 p-6 text-center transition hover:border-wa-emerald hover:bg-wa-emerald/10"
      >
        <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-wa-emerald text-white shadow-md">
          <Plus className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold">
          {pages.length ? 'Add More Pages / Photos' : 'Select ID Photos or Document Pages'}
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Select multiple images at once • Reorder before creating PDF
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleAddFiles}
          className="hidden"
        />
      </div>

      {pages.length > 0 && (
        <>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-wa-borderDark dark:bg-wa-cardDark">
            <span className="text-xs font-semibold">Page Orientation</span>
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {['portrait', 'auto'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setOrientation(mode);
                    setPdfResult(null);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-bold capitalize transition ${
                    orientation === mode
                      ? 'bg-wa-emerald text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {pages.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-wa-borderDark dark:bg-wa-cardDark"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wa-emerald/15 text-xs font-bold text-wa-emerald">
                    {idx + 1}
                  </span>
                  <img
                    src={item.url}
                    alt={item.name}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <p className="truncate text-xs font-medium">{item.name}</p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    title="Move Up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === pages.length - 1}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    title="Move Down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {!pdfResult ? (
            <button
              disabled={generating}
              onClick={handleGeneratePdf}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-wa-dark"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Building Clean PDF...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  Create PDF ({pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
                </>
              )}
            </button>
          ) : (
            <div className="space-y-3 rounded-2xl border border-wa-emerald/40 bg-white p-4 dark:bg-wa-cardDark">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-wa-emerald">PDF Ready!</span>
                <span className="text-xs font-semibold text-slate-500">
                  {formatBytes(pdfResult.blob.size)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => triggerDownload(pdfResult.blob, pdfResult.filename)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 py-3 text-sm font-bold dark:border-slate-700"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
                <button
                  onClick={() => shareToWhatsApp(pdfResult.blob, pdfResult.filename)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-wa-emerald py-3 text-sm font-bold text-white"
                >
                  <Share2 className="h-4 w-4" />
                  Share PDF
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
