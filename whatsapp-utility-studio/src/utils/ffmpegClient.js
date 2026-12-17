import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

let ffmpegInstance = null;
let loadPromise = null;

export async function getFFmpeg(onProgress, onLog) {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    if (onProgress) {
      ffmpegInstance.off('progress');
      ffmpegInstance.on('progress', ({ progress }) => {
        onProgress(Math.min(100, Math.max(0, Math.round(progress * 100))));
      });
    }
    return ffmpegInstance;
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      const ffmpeg = new FFmpeg();
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });

      ffmpegInstance = ffmpeg;
      return ffmpeg;
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }

  const instance = await loadPromise;
  if (onProgress) {
    instance.on('progress', ({ progress }) => {
      onProgress(Math.min(100, Math.max(0, Math.round(progress * 100))));
    });
  }
  if (onLog) {
    instance.on('log', ({ message }) => onLog(message));
  }
  return instance;
}
