'use client';
import { DownloadState } from '@/components/downloadPodcastButton';
import { downloadEpisodeFile } from '@/lib/downloadEpisodeFile';
import { getOpenAudioUrl } from '@/lib/openAudio';
import { markEpisodeDownloaded } from './markDownloaded';
import { useDownloadQueue, type QueueItem } from './store';
import { dropReadyFile, holdReadyFile, shouldHoldForShare } from './readyFiles';
import { useSaveFolder } from './folder';
import {
  QUEUE_STORAGE_KEY,
  SAVE_LIST_PATH,
  WORKER_LOCK,
  listenForSavedByHand,
} from './savedByHand';

type Active = { key: string; controller: AbortController };

let active: Active | null = null;
let started = false;
// Whether this tab runs the worker (only one tab does, see startDownloadQueue).
let leading = false;

/** Opens a file in a new tab if the browser still allows a popup right now. */
export const openInNewTab = (item: Pick<QueueItem, 'key' | 'url' | 'title'>) => {
  window.open(getOpenAudioUrl(item.url, item.title), '_blank', 'noopener,noreferrer');
  useDownloadQueue.getState().markOpened(item.key);
};

/** Opens one page listing every episode still to save by hand. */
export const openSaveListInNewTab = () => {
  window.open(SAVE_LIST_PATH, '_blank', 'noopener,noreferrer');
  const { items, markOpened } = useDownloadQueue.getState();
  for (const item of items) {
    if (item.status === 'needsOpen') markOpened(item.key);
  }
};

const canOpenPopupNow = () =>
  typeof navigator !== 'undefined' &&
  // Chrome/Safari/Firefox: true for a few seconds after a click.
  !!(navigator as Navigator & { userActivation?: { isActive: boolean } })
    .userActivation?.isActive;

const isOnlyItemInBatch = (item: QueueItem) =>
  !useDownloadQueue
    .getState()
    .items.some(
      (other) =>
        other.key !== item.key &&
        (other.status === 'queued' ||
          other.status === 'downloading' ||
          (other.finishedAt ?? 0) >= item.addedAt),
    );

const runItem = async (item: QueueItem) => {
  const queue = useDownloadQueue.getState();
  const controller = new AbortController();
  active = { key: item.key, controller };
  queue.start(item.key);

  let heldFile: File | null = null;
  let result: DownloadState;
  try {
    result = await downloadEpisodeFile({
      url: item.url,
      filename: item.filename,
      signal: controller.signal,
      suppressFallbackOpen: true,
      folder: useSaveFolder.getState().folder,
      onFileReady: shouldHoldForShare()
        ? (file) => {
            heldFile = file;
          }
        : undefined,
      onProgress: (received, total) => {
        if (active?.key !== item.key) return;
        useDownloadQueue
          .getState()
          .setProgress(item.key, total ? Math.min(received / total, 1) : null);
      },
    });
  } catch (error) {
    active = null;
    useDownloadQueue
      .getState()
      .finish(
        item.key,
        'failed',
        error instanceof Error ? error.message : 'Download failed',
      );
    return;
  }
  active = null;

  const state = useDownloadQueue.getState();
  const stillListed = state.items.some((i) => i.key === item.key);
  if (!stillListed) return; // removed while downloading

  switch (result) {
    case DownloadState.Downloaded:
      if (heldFile) {
        holdReadyFile(item.key, heldFile);
        state.markReady(item.key);
        return;
      }
      state.finish(item.key, 'done');
      void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
      return;
    case DownloadState.downloadedInNewTab:
    case DownloadState.DownloadOnDesktop:
      state.finish(item.key, 'needsOpen');
      // A single download straight after a click opens the tab itself, as it
      // always has (the browser still allows it). In a batch the visitor taps
      // Open instead, so tabs never pop up on their own mid-batch.
      if (canOpenPopupNow() && isOnlyItemInBatch(item)) openInNewTab(item);
      return;
    default:
      // Aborted: by Pause (put back in line) or by the page closing.
      state.requeue(item.key);
  }
};

const pump = async () => {
  if (active) return;
  const { items, paused } = useDownloadQueue.getState();
  if (paused) return;
  const next = items.find((item) => item.status === 'queued');
  if (!next) return;
  await runItem(next);
  void pump();
};

/** Aborts the download in flight if it's for this key (or any key). */
export const abortActive = (key?: string) => {
  if (active && (!key || active.key === key)) active.controller.abort();
};

/**
 * Another tab saved the queue: take its list, so this tab never writes an old
 * copy back over it. The download this tab is running keeps its own status.
 */
const adoptFromStorage = (event: StorageEvent) => {
  if (event.key !== QUEUE_STORAGE_KEY || !event.newValue) return;
  let incoming: {
    items?: QueueItem[];
    batchId?: number;
    thanksDismissedForBatch?: number | null;
  };
  try {
    incoming = (JSON.parse(event.newValue) as { state?: typeof incoming }).state ?? {};
  } catch {
    return;
  }
  if (!Array.isArray(incoming.items)) return;
  const current = useDownloadQueue.getState();
  const mine = active
    ? current.items.find((item) => item.key === active?.key)
    : undefined;
  useDownloadQueue.setState({
    items: incoming.items.map((item) =>
      mine && item.key === mine.key
        ? { ...item, status: mine.status, progress: mine.progress }
        : item,
    ),
    batchId: incoming.batchId ?? current.batchId,
    thanksDismissedForBatch:
      incoming.thanksDismissedForBatch ?? current.thanksDismissedForBatch,
    // Pause belongs to the tab that downloads; elsewhere it would only
    // show a Resume that does nothing.
    ...(leading ? {} : { paused: false }),
  });
};

/** A download another tab was running (or holding) died with that tab. */
const requeueOrphans = () => {
  const { items } = useDownloadQueue.getState();
  if (!items.some((i) => i.status === 'downloading' || i.status === 'ready')) return;
  useDownloadQueue.setState({
    items: items.map((item) =>
      item.status === 'downloading' || item.status === 'ready'
        ? { ...item, status: 'queued' as const, progress: null, finishedAt: undefined }
        : item,
    ),
    paused: true,
  });
};

const runWorker = () => {
  const unsubscribe = useDownloadQueue.subscribe((state, previous) => {
    if (state.paused && !previous.paused) {
      abortActive();
      return;
    }
    if (active && !state.items.some((item) => item.key === active?.key)) {
      abortActive(); // removed while downloading
    }
    // Free the memory of fetched files that were removed before saving.
    for (const item of previous.items) {
      if (
        item.status === 'ready' &&
        !state.items.some((i) => i.key === item.key && i.status === 'ready')
      ) {
        dropReadyFile(item.key);
      }
    }
    void pump();
  });
  void pump();

  // Done / Undo pressed on the save page, in another tab.
  const stopListening = listenForSavedByHand((key, saved) => {
    const item = useDownloadQueue.getState().items.find((i) => i.key === key);
    if (!item) return;
    useDownloadQueue.getState().setSavedByHand(key, saved);
    if (saved) void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
  });

  return () => {
    stopListening();
    unsubscribe();
    abortActive();
  };
};

/**
 * Starts the app-wide queue. Idempotent: the layout mounts it once and it
 * keeps running across client-side navigation. With several tabs open, one
 * holds a lock and downloads (and answers the save page); the others follow
 * its list through storage events, and take over if it closes.
 */
export const startDownloadQueue = () => {
  if (started || typeof window === 'undefined') return () => {};
  started = true;
  let cancelled = false;
  let stopWorker = () => {};
  let release = () => {};
  const lockAbort = new AbortController();

  window.addEventListener('storage', adoptFromStorage);

  const lead = () => {
    leading = true;
    requeueOrphans();
    stopWorker = runWorker();
  };
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (!locks) {
    lead();
  } else {
    locks
      .request(WORKER_LOCK, { signal: lockAbort.signal }, () => {
        if (cancelled) return;
        lead();
        return new Promise<void>((resolve) => {
          release = resolve;
        });
      })
      .catch(() => {}); // aborted on cleanup
  }

  return () => {
    cancelled = true;
    window.removeEventListener('storage', adoptFromStorage);
    lockAbort.abort();
    stopWorker();
    release();
    leading = false;
    started = false;
  };
};
