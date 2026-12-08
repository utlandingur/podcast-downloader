'use client';
import type { QueueItem } from './store';

/**
 * Episodes the publisher won't let us fetch are saved by hand on the save page
 * (/open-audio?list=needs), in its own tab. That page only reads the stored
 * queue. Pressing Done asks the tab running the queue to record it, so two
 * tabs never overwrite each other. If no such tab answers, the page writes the
 * stored queue itself.
 */
export const QUEUE_STORAGE_KEY = 'download-queue';
export const SAVE_LIST_PATH = '/open-audio?list=needs';
const CHANNEL = 'download-queue';
const ACK_WAIT_MS = 400;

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
  (item.status === 'needsOpen' || Boolean(item.savedByHand)) && isWebUrl(item.url);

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

/**
 * Save page: marks an item saved (or not). Resolves true when a queue tab
 * took it, false when the page wrote storage itself.
 */
export const requestSavedByHand = (key: string, saved: boolean) =>
  new Promise<boolean>((resolve) => {
    const channel = openChannel();
    const fallback = () => {
      channel?.close();
      writeStoredItem(key, saved);
      resolve(false);
    };
    if (!channel) {
      fallback();
      return;
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timer = window.setTimeout(fallback, ACK_WAIT_MS);
    channel.onmessage = (event: MessageEvent<SavedMessage>) => {
      if (event.data?.type !== 'ack' || event.data.id !== id) return;
      window.clearTimeout(timer);
      channel.close();
      resolve(true);
    };
    channel.postMessage({ type: 'saved', id, key, saved } satisfies SavedMessage);
  });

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
