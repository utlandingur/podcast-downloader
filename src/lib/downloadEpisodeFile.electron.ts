'use client';
import {
  createDownloadEpisodeFile,
  type DownloadEpisodeOptions,
  type DownloadHandlerResult,
} from '@/lib/downloadEpisodeFile.base';
import {
  cancelElectronDownload,
  downloadEpisodeViaElectron,
  subscribeElectronDownloadProgress,
} from '@/lib/electronBridge';

let downloadCounter = 0;
const nextDownloadId = () => {
  downloadCounter += 1;
  return `dl-${Date.now()}-${downloadCounter}`;
};

const electronDownloadHandler = async (
  options: DownloadEpisodeOptions,
): Promise<DownloadHandlerResult> => {
  const { url, filename, signal, onProgress } = options;
  if (signal?.aborted) return { success: false, aborted: true };

  const downloadId = nextDownloadId();
  const onAbort = () => {
    void cancelElectronDownload(downloadId);
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  const unsubscribeProgress = onProgress
    ? subscribeElectronDownloadProgress(downloadId, onProgress)
    : () => {};

  let result;
  try {
    result = await downloadEpisodeViaElectron({ url, filename, downloadId });
  } finally {
    signal?.removeEventListener('abort', onAbort);
    unsubscribeProgress();
  }

  if (!result) {
    return { success: false, error: 'Electron API unavailable.' };
  }
  if (result.success) {
    return { success: true };
  }
  if (result.aborted) {
    return { success: false, aborted: true };
  }
  return { success: false, error: result.error ?? 'Electron download failed.' };
};

export const downloadEpisodeFile = createDownloadEpisodeFile(
  electronDownloadHandler,
);
