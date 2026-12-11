'use client';
import {
  createDownloadEpisodeFile,
  type DownloadEpisodeOptions,
  type DownloadHandlerResult,
} from '@/lib/downloadEpisodeFile.base';
import { writeToFolder } from '@/lib/downloadQueue/folder';
import { saveDownloadBlob } from '@/lib/automaticBlobDownload';

const readBlobWithProgress = async (
  response: Response,
  onProgress?: DownloadEpisodeOptions['onProgress'],
): Promise<Blob> => {
  if (!onProgress || !response.body || typeof response.body.getReader !== 'function') {
    return response.blob();
  }

  const declared = Number(response.headers.get('content-length'));
  const total = Number.isFinite(declared) && declared > 0 ? declared : null;
  const type = response.headers.get('content-type') ?? undefined;
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let received = 0;
  let lastReport = 0;

  onProgress(0, total);
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    const now = Date.now();
    if (now - lastReport > 250) {
      lastReport = now;
      onProgress(received, total);
    }
  }
  onProgress(received, total ?? received);
  return new Blob(chunks, type ? { type } : undefined);
};

const webDownloadHandler = async (
  options: DownloadEpisodeOptions,
): Promise<DownloadHandlerResult> => {
  const { url, filename, signal, onProgress, onFileReady, folder } = options;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Failed to fetch the file');
    if (folder) {
      await writeToFolder(folder, filename, response, signal, onProgress);
      return { success: true };
    }
    const blob = await readBlobWithProgress(response, onProgress);
    if (signal?.aborted) return { success: false, aborted: true };
    if (!blob || blob.size === 0) throw new Error('Received empty blob.');

    if (onFileReady) {
      onFileReady(
        new File([blob], filename, { type: blob.type || 'audio/mpeg' }),
      );
      return { success: true };
    }

    await saveDownloadBlob(blob, filename, signal);
    return { success: true };
  } catch (error) {
    if (signal?.aborted || (error as Error).name === 'AbortError') {
      return { success: false, aborted: true };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
};

export const downloadEpisodeFile = createDownloadEpisodeFile(webDownloadHandler);
