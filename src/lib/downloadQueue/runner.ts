'use client';
import { DownloadState } from '@/components/downloadPodcastButton';
import { downloadEpisodeFile } from '@/lib/downloadEpisodeFile';
import { getOpenAudioUrl } from '@/lib/openAudio';
import { markEpisodeDownloaded } from './markDownloaded';
import { useDownloadQueue, type QueueItem } from './store';
import { dropReadyFile, holdReadyFile, shouldHoldForShare } from './readyFiles';
import { useSaveFolder } from './folder';
import {
  SAVE_LIST_LOCK,
  SAVE_LIST_PATH,
  listenForSavedByHand,
} from './savedByHand';

type Active = { key: string; controller: AbortController | null };

let active: Active | null = null;
let started = false;

/** Opens a file in a new tab if the browser still allows a popup right now. */
export const openInNewTab = (item: Pick<QueueItem, 'key' | 'url' | 'title'>) => {
  window.open(getOpenAudioUrl(item.url, item.title), '_blank', 'noopener,noreferrer');
  useDownloadQueue.getState().markOpened(item.key);
};

// This tab answers Done on the save page while it holds SAVE_LIST_LOCK.
let answeringSaveList = false;
let releaseSaveList: (() => void) | null = null;
// Bumped by every claim and by stopping, so a late grant from an older
// claim lets the lock go instead of holding it with nobody listening.
let saveListClaim = 0;
let claimPending = false;

/**
 * Makes this tab the one that records Done from the save page, so only one
 * tab ever writes a Done.
 * - steal: Open all was pressed here, and this tab knows those episodes, so
 *   it takes over from any other tab.
 * - otherwise: only if no tab has it, e.g. this tab was reloaded after
 *   pressing Open all and blocked episodes are still waiting.
 */
const claimSaveList = (steal: boolean) => {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (!locks || answeringSaveList || (claimPending && !steal)) return;
  const claim = ++saveListClaim;
  claimPending = true;
  locks
    .request(
      SAVE_LIST_LOCK,
      steal ? { steal: true } : { ifAvailable: true },
      (lock) => {
        if (claim !== saveListClaim) return; // stopped or superseded meanwhile
        claimPending = false;
        if (!lock) return; // another tab answers
        answeringSaveList = true;
        return new Promise<void>((resolve) => {
          releaseSaveList = resolve;
        });
      },
    )
    .catch(() => {
      // Another tab took over (or the request was dropped).
      if (claim !== saveListClaim) return;
      claimPending = false;
      answeringSaveList = false;
      releaseSaveList = null;
    });
};

const stopAnsweringSaveList = () => {
  saveListClaim += 1;
  claimPending = false;
  answeringSaveList = false;
  releaseSaveList?.();
  releaseSaveList = null;
};

const countToOpen = (items: QueueItem[]) =>
  items.filter((item) => item.status === 'needsOpen').length;

/** Opens one page listing every episode still to save by hand. */
export const openSaveListInNewTab = () => {
  window.open(SAVE_LIST_PATH, '_blank', 'noopener,noreferrer');
  claimSaveList(true);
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
  // Without cancellation support, keep the existing manual-save path usable.
  if (typeof AbortController === 'undefined') {
    active = { key: item.key, controller: null };
    try {
      queue.finish(item.key, 'needsOpen');
    } finally {
      active = null;
    }
    return;
  }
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
  if (active && (!key || active.key === key)) active.controller?.abort();
};

/**
 * Starts the single, app-wide queue worker. Idempotent: the layout mounts it
 * once and it keeps running across client-side navigation.
 */
export const startDownloadQueue = () => {
  if (started || typeof window === 'undefined') return () => {};
  started = true;

  const unsubscribe = useDownloadQueue.subscribe((state, previous) => {
    // New blocked episodes: answer the save page if no other tab does.
    if (countToOpen(state.items) > countToOpen(previous.items)) claimSaveList(false);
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

  // Done / Undo pressed on the save page, in another tab. Only the tab that
  // holds the save-list lock answers; the others keep out of it.
  const stopListening = listenForSavedByHand((key, saved) => {
    if (!answeringSaveList) return null;
    const item = useDownloadQueue.getState().items.find((i) => i.key === key);
    if (!item) return false;
    useDownloadQueue.getState().setSavedByHand(key, saved);
    if (saved) void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
    return true;
  });

  // Back after a reload with blocked episodes still listed: answer again.
  if (countToOpen(useDownloadQueue.getState().items) > 0) claimSaveList(false);

  return () => {
    stopAnsweringSaveList();
    stopListening();
    unsubscribe();
    abortActive();
    started = false;
  };
};
