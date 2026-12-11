export type RecentPodcast = {
  id: string;
  title: string;
  image?: string;
};

export const RECENT_PODCASTS_KEY = 'recent-podcasts';
export const MAX_RECENT_PODCASTS = 8;

const isRecentPodcast = (value: unknown): value is RecentPodcast =>
  !!value &&
  typeof (value as RecentPodcast).id === 'string' &&
  typeof (value as RecentPodcast).title === 'string';

// Accessing the localStorage property itself can throw (e.g. blocked storage).
const getStorage = (storage?: Storage): Storage | undefined => {
  try {
    return storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  } catch {
    return undefined;
  }
};

export const readRecentPodcasts = (storage?: Storage): RecentPodcast[] => {
  const store = getStorage(storage);
  if (!store) return [];
  try {
    const parsed: unknown = JSON.parse(store.getItem(RECENT_PODCASTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isRecentPodcast) : [];
  } catch {
    return [];
  }
};

/** Most recent first, no duplicates, capped at MAX_RECENT_PODCASTS. */
export const rememberRecentPodcast = (
  podcast: RecentPodcast,
  storage?: Storage,
): RecentPodcast[] => {
  const store = getStorage(storage);
  if (!store) return [];
  const next = [
    podcast,
    ...readRecentPodcasts(store).filter((p) => p.id !== podcast.id),
  ].slice(0, MAX_RECENT_PODCASTS);
  try {
    store.setItem(RECENT_PODCASTS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): recently opened is a nicety.
  }
  return next;
};

export const clearRecentPodcasts = (storage?: Storage) => {
  const store = getStorage(storage);
  try {
    store?.removeItem(RECENT_PODCASTS_KEY);
  } catch {
    // Recently opened is optional when storage is blocked.
  }
};
