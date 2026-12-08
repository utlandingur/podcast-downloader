'use client';
import type { QueueItem } from './store';

/**
 * Episodes the publisher won't let us fetch are saved by hand on the save page
 * (/open-audio?list=needs), in its own tab. That page only reads the stored
 * queue. Pressing Done asks the tab running the queue (the one holding
 * WORKER_LOCK) to record it, so two tabs never overwrite each other. Only when
 * no tab runs the queue does the page write the stored queue itself.
 */
export const QUEUE_STORAGE_KEY = 'download-queue';
export const SAVE_LIST_PATH = '/open-audio?list=needs';
/** Held by the one tab that downloads (see startDownloadQueue). */
export const WORKER_LOCK = 'podcasttomp3-download-worker';
const CHANNEL = 'download-queue';
// Browsers without Web Locks: we can't tell whether a queue tab exists.
const ACK_WAIT_UNKNOWN_MS = 400;
// A queue tab exists but may be busy or asleep in the background.
const ACK_WAIT_LEADER_MS = 3000;

type SavedMessage =
  | { type: 'saved'; id: string; key: string; saved: boolean }
  | { type: 'ack'; id: string };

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
    if (!items.some((item) => item.key === key)) return false;
    parsed.state.items = items.map((item) =>
      item.key === key ? applySavedByHand(item, saved) : item,
    );
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(parsed));
    return true;
  } catch {
    return false;
  }
};

const openChannel = () =>
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL);

/** true / false when the browser can tell whether a tab runs the queue. */
const hasQueueTab = async (): Promise<boolean | null> => {
  try {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    if (!locks) return null;
    const { held = [] } = await locks.query();
    return held.some((lock) => lock.name === WORKER_LOCK);
  } catch {
    return null;
  }
};

/**
 * - sent: a queue tab recorded it.
 * - waiting: a queue tab exists but hasn't answered yet; it will on waking.
 * - stored: no queue tab, so this page wrote it (and should mark it
 *   downloaded itself).
 * - failed: nothing recorded it.
 */
export type SavedResult = 'sent' | 'waiting' | 'stored' | 'failed';

/** Save page: marks an item saved (or not). */
export const requestSavedByHand = async (
  key: string,
  saved: boolean,
): Promise<SavedResult> => {
  const queueTab = await hasQueueTab();
  const channel = queueTab === false ? null : openChannel();
  const storeHere = (): SavedResult =>
    writeStoredItem(key, saved) ? 'stored' : 'failed';
  if (!channel) return storeHere();

  return new Promise<SavedResult>((resolve) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timer = window.setTimeout(
      () => {
        channel.close();
        // Never write over a live queue tab: its next save would undo ours.
        resolve(queueTab ? 'waiting' : storeHere());
      },
      queueTab ? ACK_WAIT_LEADER_MS : ACK_WAIT_UNKNOWN_MS,
    );
    channel.onmessage = (event: MessageEvent<SavedMessage>) => {
      if (event.data?.type !== 'ack' || event.data.id !== id) return;
      window.clearTimeout(timer);
      channel.close();
      resolve('sent');
    };
    channel.postMessage({ type: 'saved', id, key, saved } satisfies SavedMessage);
  });
};

/** Queue tab: applies Done / Undo from the save page. Returns a cleanup. */
export const listenForSavedByHand = (
  apply: (key: string, saved: boolean) => void,
) => {
  const channel = openChannel();
  if (!channel) return () => {};
  channel.onmessage = (event: MessageEvent<SavedMessage>) => {
    const message = event.data;
    if (message?.type !== 'saved') return;
    apply(message.key, message.saved);
    channel.postMessage({ type: 'ack', id: message.id } satisfies SavedMessage);
  };
  return () => channel.close();
};
