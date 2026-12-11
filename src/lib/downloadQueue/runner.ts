'use client';
import { DownloadState } from '@/components/downloadPodcastButton';
import { downloadEpisodeFile } from '@/lib/downloadEpisodeFile';
import { getOpenAudioUrl } from '@/lib/openAudio';
import { canAbortDownloads } from '@/lib/browserAbortController';
import { markEpisodeDownloaded } from './markDownloaded';
import { canPersistQueue, useDownloadQueue, type QueueItem } from './store';
import { dropReadyFile, holdReadyFile, shouldHoldForShare } from './readyFiles';
import { useSaveFolder } from './folder';
import {
  SAVE_LIST_LOCK,
  SAVE_LIST_PATH,
  getSaveListLocks,
  isOnSaveList,
  listenForSavedByHand,
  readStoredItems,
} from './savedByHand';

type Active = { key: string; controller: AbortController | null; id: number };

let active: Active | null = null;
let nextAttempt = 0;
let started = false;
let stopListeningForSaveList: (() => void) | null = null;
let canQuerySaveListLocks = false;
let saveListLockRequestFailed = false;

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
  const locks = getSaveListLocks();
  if (!locks || !stopListeningForSaveList || answeringSaveList || (claimPending && !steal)) return;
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
    .catch((error) => {
      // Another tab took over (or the request was dropped).
      if (claim !== saveListClaim) return;
      if (error?.name !== 'AbortError') saveListLockRequestFailed = true;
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

export const canOpenSaveListInNewTab = () => {
  if (
    typeof window === 'undefined' ||
    !canQuerySaveListLocks ||
    saveListLockRequestFailed ||
    !stopListeningForSaveList ||
    !canPersistQueue()
  ) return false;

  const stored = new Map(readStoredItems().filter(isOnSaveList).map((item) => [item.key, item]));
  return useDownloadQueue.getState().items.every((item) =>
    item.status !== 'needsOpen' ||
    (stored.get(item.key)?.status === 'needsOpen' && stored.get(item.key)?.url === item.url),
  );
};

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

const stillDownloading = (items: QueueItem[], attempt: Active) =>
  items.some((item) =>
    item.key === attempt.key && item.status === 'downloading' && item.attempt === attempt.id,
  );

const runItem = async (item: QueueItem) => {
  const queue = useDownloadQueue.getState();
  // Without cancellation support, keep the existing manual-save path usable.
  if (!canAbortDownloads()) {
    active = { key: item.key, controller: null, id: ++nextAttempt };
    try {
      queue.finish(item.key, 'needsOpen');
    } finally {
      active = null;
    }
    return;
  }
  const controller = new AbortController();
  const attempt = { key: item.key, controller, id: ++nextAttempt };
  active = attempt;
  queue.start(item.key, attempt.id);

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
        const state = useDownloadQueue.getState();
        if (active === attempt && stillDownloading(state.items, attempt)) {
          state.setProgress(item.key, total ? Math.min(received / total, 1) : null);
        }
      },
    });
  } catch (error) {
    const state = useDownloadQueue.getState();
    active = null;
    if (stillDownloading(state.items, attempt)) {
      state.finish(item.key, 'failed', error instanceof Error ? error.message : 'Download failed');
    }
    return;
  }
  active = null;

  const state = useDownloadQueue.getState();
  if (!stillDownloading(state.items, attempt)) return;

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
  if (!started || active) return;
  const { items, paused } = useDownloadQueue.getState();
  // iOS needs a tap to save a fetched file. Keep one ready instead of buffering
  // a full batch of episodes while the visitor works through the share sheet.
  if (paused || items.some((item) => item.status === 'ready')) return;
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
    if (active?.controller && !stillDownloading(state.items, active)) {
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
  // Done / Undo pressed on the save page, in another tab. Only the tab that
  // holds the save-list lock answers; the others keep out of it.
  stopListeningForSaveList = listenForSavedByHand((key, saved) => {
    if (!answeringSaveList) return null;
    const item = useDownloadQueue.getState().items.find((i) => i.key === key);
    if (!item || !useDownloadQueue.getState().setSavedByHand(key, saved)) return false;
    if (saved) void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
    return true;
  });
  const listener = stopListeningForSaveList;
  const locks = getSaveListLocks();
  if (listener && locks) {
    void Promise.resolve()
      .then(() => locks.query())
      .then(() => {
        if (stopListeningForSaveList === listener) canQuerySaveListLocks = true;
      }, () => { /* keep the save list in this tab when lock access is denied */ });
  }
  void pump();

  // Back after a reload with blocked episodes still listed: answer again.
  if (countToOpen(useDownloadQueue.getState().items) > 0) claimSaveList(false);

  return () => {
    stopAnsweringSaveList();
    stopListeningForSaveList?.();
    stopListeningForSaveList = null;
    canQuerySaveListLocks = false;
    saveListLockRequestFailed = false;
    unsubscribe();
    abortActive();
    started = false;
  };
};
