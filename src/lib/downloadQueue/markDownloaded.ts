'use client';
import { useUserStore } from '@/hooks/useUserStore';

export const localDownloadsKey = (podcastId: string) =>
  `podcast-downloads:${podcastId}`;

export const readLocalDownloads = (podcastId: string): string[] => {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(localDownloadsKey(podcastId)) ?? '[]',
    );
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

/**
 * Remembers a finished download: on the account when signed in, otherwise in
 * this browser (synced to the account on next sign-in by useEpisodesView).
 */
export const markEpisodeDownloaded = async (
  podcastId: string,
  episodeId: string,
  title?: string,
) => {
  const { user, addDownloadedEpisode } = useUserStore.getState();
  if (user) {
    try {
      await addDownloadedEpisode(podcastId, episodeId, title);
      return;
    } catch (error) {
      console.error('Failed to save downloaded episode', error);
    }
  }
  try {
    const next = Array.from(
      new Set([...readLocalDownloads(podcastId), episodeId]),
    );
    localStorage.setItem(localDownloadsKey(podcastId), JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode): the queue still shows it as done.
  }
};
