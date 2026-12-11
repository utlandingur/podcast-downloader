'use client';
import type { QueueItem } from './store';

/**
 * Episodes the publisher won't let us fetch are saved by hand on the save page
 * (/open-audio?list=needs), in its own tab. That page only reads the stored
 * queue. Pressing Done asks the tab where Open all was pressed (the one
 * holding SAVE_LIST_LOCK) to record it, since that tab's queue would
 * otherwise overwrite the change on its next save. Only when no tab holds
 * the lock does the page write the stored queue itself.
 */
export const QUEUE_STORAGE_KEY = 'download-queue';
export const SAVE_LIST_PATH = '/open-audio?list=needs';
export const LIVE_SAVE_LIST_PATH = `${SAVE_LIST_PATH}&queue=live`;
/** Held by the tab that answers the save page (see claimSaveList). */
export const SAVE_LIST_LOCK = 'podcasttomp3-save-list';
const CHANNEL = 'download-queue';
// The answering tab may be busy or asleep in the background.
const ACK_WAIT_MS = 3000;

type SavedMessage =
  | { type: 'saved'; id: string; key: string; saved: boolean }
  // applied: false when that tab's Downloads no longer has the episode.
  | { type: 'ack'; id: string; applied: boolean };

/** The item after the visitor marks it saved (or takes that back). */
export const applySavedByHand = (item: QueueItem, saved: boolean): QueueItem =>
  saved
    ? {
        ...item,
        status: 'done',
        progress: 1,
        finishedAt: Date.now(),
        savedByHand: true,
      }
    : {
        ...item,
        status: 'needsOpen',
        progress: null,
        savedByHand: undefined,
      };

// Feed links are untrusted: only web links become save buttons.
const isWebUrl = (url: unknown) => {
  if (typeof url !== 'string') return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

/** Items for the save page: still to save by hand, or marked saved there. */
export const isOnSaveList = (item: QueueItem) =>
  (item.status === 'needsOpen' || isSavedByHand(item)) && isWebUrl(item.url);

export const isSavedByHand = (item: QueueItem) =>
  item.status === 'done' && Boolean(item.savedByHand);

type Stored = { state?: { items?: QueueItem[] } };

export const readStoredItems = (): QueueItem[] => {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Stored;
    return Array.isArray(parsed.state?.items) ? parsed.state.items : [];
  } catch {
    return [];
  }
};

const writeStoredItem = (key: string, saved: boolean) => {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Stored;
    const items = parsed.state?.items;
    if (!parsed.state || !Array.isArray(items)) return false;
    // Removed from Downloads meanwhile: nothing to record.
    if (!items.some((item) => item.key === key && isOnSaveList(item))) return false;
    parsed.state.items = items.map((item) =>
      item.key === key ? applySavedByHand(item, saved) : item,
    );
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(parsed));
    return true;
  } catch {
    return false;
  }
};

const openChannel = () => {
  try {
    return typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL) : null;
  } catch {
    return null;
  }
};

export const getSaveListLocks = () => {
  try {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
    return typeof locks?.request === 'function' && typeof locks.query === 'function'
      ? locks
      : undefined;
  } catch {
    return undefined;
  }
};

/** true / false when the browser can tell whether a tab runs the queue. */
const hasQueueTab = async (): Promise<boolean | null> => {
  try {
    const locks = getSaveListLocks();
    if (!locks) return null;
    const { held = [] } = await locks.query();
    return held.some((lock) => lock.name === SAVE_LIST_LOCK);
  } catch {
    return null;
  }
};

/**
 * - sent: the answering tab recorded it.
 * - waiting: that tab hasn't answered yet; it will when it wakes.
 * - stored: no answering tab (or it no longer had the episode), so this page
 *   wrote it, and should mark the episode downloaded itself.
 * - failed: nothing recorded it.
 */
export type SavedResult = 'sent' | 'waiting' | 'stored' | 'failed';

/** Save page: marks an item saved (or not). */
export const requestSavedByHand = async (
  key: string,
  saved: boolean,
): Promise<SavedResult> => {
  const storeHere = (): SavedResult =>
    writeStoredItem(key, saved) ? 'stored' : 'failed';
  // No answering tab (or no way to tell): record it here.
  const channel = (await hasQueueTab()) ? openChannel() : null;
  if (!channel) return storeHere();

  return new Promise<SavedResult>((resolve) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timer = window.setTimeout(() => {
      channel.close();
      // Never write over a live tab: its next save would undo ours.
      resolve('waiting');
    }, ACK_WAIT_MS);
    channel.onmessage = (event: MessageEvent<SavedMessage>) => {
      if (event.data?.type !== 'ack' || event.data.id !== id) return;
      window.clearTimeout(timer);
      channel.close();
      resolve(event.data.applied ? 'sent' : storeHere());
    };
    channel.postMessage({ type: 'saved', id, key, saved } satisfies SavedMessage);
  });
};

/**
 * Queue tab: applies Done / Undo from the save page. `apply` returns null
 * when this tab isn't the one answering, else whether it had the episode.
 * Returns a cleanup.
 */
export const listenForSavedByHand = (
  apply: (key: string, saved: boolean) => boolean | null,
) => {
  const channel = openChannel();
  if (!channel) return null;
  channel.onmessage = (event: MessageEvent<SavedMessage>) => {
    const message = event.data;
    if (message?.type !== 'saved') return;
    const applied = apply(message.key, message.saved);
    if (applied === null) return;
    channel.postMessage({ type: 'ack', id: message.id, applied } satisfies SavedMessage);
  };
  return () => channel.close();
};
