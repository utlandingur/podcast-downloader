'use client';
import { markEpisodeDownloaded } from './markDownloaded';
import { useDownloadQueue, type QueueItem } from './store';

/**
 * iPhone/iPad: a fetched episode can only go to the share sheet from a tap, so
 * the runner keeps the file here (memory only) and the item shows "Save".
 */
const readyFiles = new Map<string, File>();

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

const saveWithAnchor = (file: File) => {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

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
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: item.title });
    } else {
      saveWithAnchor(file);
    }
  } catch (error) {
    // Closing the share sheet is not a failure: keep the file for another go.
    if ((error as Error).name === 'AbortError') return;
    saveWithAnchor(file);
  }
  readyFiles.delete(item.key);
  queue.finish(item.key, 'done');
  void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
};
