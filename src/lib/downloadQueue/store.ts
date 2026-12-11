'use client';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { QUEUE_STORAGE_KEY, applySavedByHand, isOnSaveList } from './savedByHand';

export type QueueStatus =
  | 'queued'
  | 'downloading'
  | 'done'
  // The publisher's server blocked an in-browser download: the visitor has to
  // open the file in a new tab (a click is needed, so popups aren't blocked).
  | 'needsOpen'
  // iPhone/iPad: fetched and waiting for a tap on Save (share sheet).
  | 'ready'
  | 'failed';

export type QueueInput = {
  podcastId: string;
  podcastName: string;
  episodeId: string;
  title: string;
  url: string;
  filename: string;
  sizeBytes?: number | null;
};

export type QueueItem = QueueInput & {
  key: string;
  status: QueueStatus;
  /** Identifies the current transfer, even if an episode is removed and added again. */
  attempt?: number;
  /** 0–1 while downloading when the size is known, otherwise null. */
  progress: number | null;
  error?: string;
  addedAt: number;
  finishedAt?: number;
  /** Set once the file was opened in a new tab (for 'needsOpen' items). */
  openedAt?: number;
  /** Blocked by the publisher, then marked saved on the save page. */
  savedByHand?: boolean;
};

type QueueState = {
  items: QueueItem[];
  paused: boolean;
  /** Whether the visitor has opened the panel (vs the collapsed pill). */
  expanded: boolean;
  /** Bumped when a new batch starts, so the thank-you card can show again. */
  batchId: number;
  thanksDismissedForBatch: number | null;
};

type QueueActions = {
  enqueue: (inputs: QueueInput[]) => number;
  start: (key: string, attempt?: number) => void;
  setProgress: (key: string, progress: number | null) => void;
  finish: (key: string, status: 'done' | 'needsOpen' | 'failed', error?: string) => void;
  markReady: (key: string) => void;
  requeue: (key: string) => void;
  retry: (key: string) => void;
  markOpened: (key: string) => void;
  /** Done / Undo on the save page, for an episode saved from the browser. */
  setSavedByHand: (key: string, saved: boolean) => boolean;
  remove: (key: string) => void;
  /** Removes downloaded items (not failed or still-to-open ones). */
  clearDone: () => void;
  /** Stops the current download and removes everything waiting. */
  cancelPending: () => void;
  /** Empties the list. Saved files stay on the device. */
  clearAll: () => void;
  pause: () => void;
  resume: () => void;
  setExpanded: (expanded: boolean) => void;
  dismissThanks: () => void;
};

export const queueKey = (podcastId: string, episodeId: string) =>
  `${podcastId}:${episodeId}`;

// Automatic history is capped. Keep manual rows available while the user saves
// or undoes them, and keep failed items available to retry.
const MAX_FINISHED_KEPT = 50;

const isFinished = (status: QueueStatus) =>
  status === 'done' || status === 'needsOpen' || status === 'failed';

const trimFinished = (items: QueueItem[]) => {
  const finished = items.filter((item) => item.status === 'done' && !item.savedByHand);
  if (finished.length <= MAX_FINISHED_KEPT) return items;
  const drop = new Set(
    finished
      .sort((a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0))
      .slice(0, finished.length - MAX_FINISHED_KEPT)
      .map((item) => item.key),
  );
  return items.filter((item) => !drop.has(item.key));
};

const update = (
  items: QueueItem[],
  key: string,
  patch: Partial<QueueItem>,
): QueueItem[] =>
  items.map((item) => (item.key === key ? { ...item, ...patch } : item));

let queueStorageWritable = true;
export const canPersistQueue = () => queueStorageWritable;

export const useDownloadQueue = create<QueueState & QueueActions>()(
  persist(
    (set, get) => ({
      items: [],
      paused: false,
      expanded: false,
      batchId: 0,
      thanksDismissedForBatch: null,

      enqueue: (inputs) => {
        const existing = new Map(get().items.map((item) => [item.key, item]));
        const now = Date.now();
        const added: QueueItem[] = [];
        const requeued = new Set<string>();
        for (const input of inputs) {
          const key = queueKey(input.podcastId, input.episodeId);
          const current = existing.get(key);
          if (current && !isFinished(current.status)) continue; // already waiting
          if (current) {
            requeued.add(key);
            continue;
          }
          const item: QueueItem = {
            ...input,
            key,
            status: 'queued',
            progress: null,
            addedAt: now,
          };
          added.push(item);
          existing.set(key, item);
        }
        const count = added.length + requeued.size;
        if (count === 0) return 0;
        set((state) => {
          const hadActive = state.items.some(
            (item) => !isFinished(item.status),
          );
          return {
            items: trimFinished([
              ...state.items.map((item) =>
                requeued.has(item.key)
                  ? {
                      ...item,
                      status: 'queued' as const,
                      progress: null,
                      error: undefined,
                      attempt: undefined,
                      finishedAt: undefined,
                      openedAt: undefined,
                      savedByHand: undefined,
                      addedAt: now,
                    }
                  : item,
              ),
              ...added,
            ]),
            paused: false,
            batchId: hadActive ? state.batchId : state.batchId + 1,
          };
        });
        return count;
      },

      start: (key, attempt) =>
        set((state) => ({
          items: update(state.items, key, {
            status: 'downloading',
            attempt,
            progress: null,
            error: undefined,
          }),
        })),

      setProgress: (key, progress) =>
        set((state) => ({ items: update(state.items, key, { progress }) })),

      finish: (key, status, error) =>
        set((state) => ({
          items: trimFinished(
            update(state.items, key, {
              status,
              attempt: undefined,
              error,
              progress: status === 'done' ? 1 : null,
              finishedAt: Date.now(),
              savedByHand: undefined,
            }),
          ),
        })),

      markReady: (key) =>
        set((state) => ({
          items: update(state.items, key, {
            status: 'ready',
            attempt: undefined,
            progress: 1,
            finishedAt: Date.now(),
          }),
        })),

      // Back to waiting without counting as a retry (used when pausing).
      requeue: (key) =>
        set((state) => ({
          items: update(state.items, key, { status: 'queued', progress: null, attempt: undefined }),
        })),

      retry: (key) =>
        set((state) => ({
          items: update(state.items, key, {
            status: 'queued',
            progress: null,
            error: undefined,
            attempt: undefined,
            finishedAt: undefined,
            openedAt: undefined,
            savedByHand: undefined,
          }),
          paused: false,
        })),

      markOpened: (key) =>
        set((state) => ({
          items: update(state.items, key, { openedAt: Date.now() }),
        })),

      setSavedByHand: (key, saved) => {
        const item = get().items.find((entry) => entry.key === key);
        if (!item || !isOnSaveList(item)) return false;
        set((state) => ({
          items: update(state.items, key, applySavedByHand(item, saved)),
        }));
        return true;
      },

      remove: (key) =>
        set((state) => ({
          items: state.items.filter((item) => item.key !== key),
        })),

      clearDone: () =>
        set((state) => ({
          items: state.items.filter((item) => item.status !== 'done'),
        })),

      cancelPending: () =>
        set((state) => ({
          items: state.items.filter(
            (item) => item.status !== 'queued' && item.status !== 'downloading',
          ),
          paused: false,
        })),

      clearAll: () => set({ items: [], paused: false, expanded: false }),

      pause: () => set({ paused: true }),
      resume: () => set({ paused: false }),
      setExpanded: (expanded) => set({ expanded }),
      dismissThanks: () =>
        set((state) => ({ thanksDismissedForBatch: state.batchId })),
    }),
    {
      name: QUEUE_STORAGE_KEY,
      version: 1,
      // Persistence must never prevent the in-memory queue from advancing.
      storage: createJSONStorage(() => ({
        getItem: (key) => {
          try { return localStorage.getItem(key); } catch { return null; }
        },
        setItem: (key, value) => {
          try {
            localStorage.setItem(key, value);
            queueStorageWritable = true;
          } catch {
            queueStorageWritable = false;
          }
        },
        removeItem: (key) => {
          try { localStorage.removeItem(key); } catch { /* optional persistence */ }
        },
      })),
      partialize: (state) => ({
        items: state.items,
        batchId: state.batchId,
        thanksDismissedForBatch: state.thanksDismissedForBatch,
      }),
      // A download in flight (or fetched but not yet saved) when the tab
      // closed can't resume: its bytes are gone. Put it back in line and wait
      // for the visitor to press Resume.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<QueueState>;
        if (!Array.isArray(saved.items)) return current;
        const items = saved.items.map((item) =>
          item.status === 'downloading' || item.status === 'ready'
            ? {
                ...item,
                status: 'queued' as const,
                progress: null,
                attempt: undefined,
                finishedAt: undefined,
              }
            : item,
        );
        return {
          ...current,
          ...saved,
          items,
          paused: items.some((item) => item.status === 'queued'),
          expanded: false,
        };
      },
    },
  ),
);

export type QueueSummary = {
  total: number;
  done: number;
  needsOpen: number;
  /** Fetched on iPhone/iPad, waiting for the visitor to tap Save. */
  ready: number;
  failed: number;
  queued: number;
  downloading: number;
  active: boolean;
  /** Overall progress of items that can finish here (excludes failed / new tab). */
  percent: number;
  current?: QueueItem;
};

export const summariseQueue = (items: QueueItem[]): QueueSummary => {
  let done = 0;
  let needsOpen = 0;
  let ready = 0;
  let failed = 0;
  let queued = 0;
  let downloading = 0;
  let progressSum = 0;
  let current: QueueItem | undefined;
  for (const item of items) {
    if (item.status === 'done') {
      done += 1;
      progressSum += 1;
    } else if (item.status === 'ready') {
      ready += 1;
      progressSum += 1;
    } else if (item.status === 'needsOpen') needsOpen += 1;
    else if (item.status === 'failed') failed += 1;
    else if (item.status === 'queued') queued += 1;
    else if (item.status === 'downloading') {
      downloading += 1;
      progressSum += item.progress ?? 0;
      current = current ?? item;
    }
  }
  const countable = done + ready + queued + downloading;
  return {
    total: items.length,
    done,
    needsOpen,
    ready,
    failed,
    queued,
    downloading,
    active: queued + downloading > 0,
    percent: countable === 0 ? 0 : Math.round((progressSum / countable) * 100),
    current,
  };
};
