'use client';
import { trySaveDownloadBlob } from '@/lib/automaticBlobDownload';
import { markEpisodeDownloaded } from './markDownloaded';
import { useDownloadQueue, type QueueItem } from './store';

/**
 * iPhone/iPad: a fetched episode can only go to the share sheet from a tap, so
 * the runner keeps the file here (memory only) and the item shows "Save".
 */
const readyFiles = new Map<string, File>();
const savingFiles = new Set<File>();

export const isIOS = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    // iPadOS reports itself as a Mac with touch.
    (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  );
};

/** Whether files should wait for a tap and go through the share sheet. */
export const shouldHoldForShare = () =>
  isIOS() && typeof navigator.share === 'function';

export const holdReadyFile = (key: string, file: File) => {
  readyFiles.set(key, file);
};

export const dropReadyFile = (key: string) => {
  readyFiles.delete(key);
};

export const hasReadyFile = (key: string) => readyFiles.has(key);

/** Call from a click: opens the share sheet (Save to Files) for this item. */
export const saveReadyFile = async (
  item: Pick<QueueItem, 'key' | 'podcastId' | 'episodeId' | 'title'>,
) => {
  const queue = useDownloadQueue.getState();
  const file = readyFiles.get(item.key);
  if (!file) {
    // The page was reloaded and the bytes are gone: fetch it again.
    queue.retry(item.key);
    return;
  }
  if (savingFiles.has(file)) return;
  savingFiles.add(file);
  try {
    let shared = false;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: item.title });
        shared = true;
      } catch (error) {
        // Dismissing the share sheet keeps the file ready for another tap.
        if ((error as Error).name === 'AbortError') return;
      }
    }
    if (readyFiles.get(item.key) !== file) return;
    let saved = shared;
    if (!shared) {
      try {
        if (!trySaveDownloadBlob(file, file.name)) return;
        saved = true;
      } catch {
        // Offer the original file link when the browser cannot save a Blob.
      }
    }
    readyFiles.delete(item.key);
    queue.finish(item.key, saved ? 'done' : 'needsOpen');
    if (saved) void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
  } finally {
    savingFiles.delete(file);
  }
};
