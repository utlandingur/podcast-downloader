'use client';
import { useEffect, useMemo, useState } from 'react';
import { useQueueDoneEpisodeIds } from '@/lib/downloadQueue/hooks';
import {
  localDownloadsKey,
  readLocalDownloads,
} from '@/lib/downloadQueue/markDownloaded';
import { useUserStore } from '@/hooks/useUserStore';
import { getUserPodcastInfo } from '@/lib/getUserPodcastInfo';
import { useEpisodePages } from './useEpisodePages';

export const useEpisodesView = (podcastId: string, episodeCount = 0) => {
  const { user, addDownloadedEpisode } = useUserStore((state) => state);
  const [localDownloadedIds, setLocalDownloadedIds] = useState<string[]>([]);
  const queueDoneIds = useQueueDoneEpisodeIds(podcastId);
  const userPodcastInfo = getUserPodcastInfo(podcastId, user?.info);

  // Downloads saved in this browser (re-read as the queue finishes more).
  useEffect(() => {
    setLocalDownloadedIds(readLocalDownloads(podcastId));
  }, [podcastId, queueDoneIds.length]);

  // Signed in: move this browser's downloads onto the account.
  useEffect(() => {
    if (!user || localDownloadedIds.length === 0) return;
    let cancelled = false;

    const syncLocalDownloads = async () => {
      const already = new Set(userPodcastInfo?.downloaded_episodes ?? []);
      const toSync = localDownloadedIds.filter((id) => !already.has(id));
      try {
        for (const id of toSync) {
          await addDownloadedEpisode(podcastId, id);
        }
        if (!cancelled) {
          window.localStorage.removeItem(localDownloadsKey(podcastId));
          setLocalDownloadedIds([]);
        }
      } catch (error) {
        console.error('Failed syncing local downloads', error);
      }
    };

    syncLocalDownloads();

    return () => {
      cancelled = true;
    };
  }, [user, localDownloadedIds, podcastId, addDownloadedEpisode, userPodcastInfo]);

  const downloadedIds = useMemo(
    () => [
      ...(userPodcastInfo?.downloaded_episodes ?? []),
      ...localDownloadedIds,
      ...queueDoneIds,
    ],
    [userPodcastInfo, localDownloadedIds, queueDoneIds],
  );

  return useEpisodePages({ podcastId, episodeCount, downloadedIds });
};
