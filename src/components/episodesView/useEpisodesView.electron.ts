'use client';
import { useEffect, useMemo, useState } from 'react';
import { useQueueDoneEpisodeIds } from '@/lib/downloadQueue/hooks';
import { readLocalDownloads } from '@/lib/downloadQueue/markDownloaded';
import { useUserStore } from '@/hooks/useUserStore';
import { getUserPodcastInfo } from '@/lib/getUserPodcastInfo';
import { useEpisodePages } from './useEpisodePages';

export const useEpisodesView = (podcastId: string, episodeCount = 0) => {
  const user = useUserStore((state) => state.user);
  const [localDownloadedIds, setLocalDownloadedIds] = useState<string[]>([]);
  const queueDoneIds = useQueueDoneEpisodeIds(podcastId);
  const userPodcastInfo = getUserPodcastInfo(podcastId, user?.info);

  useEffect(() => {
    setLocalDownloadedIds(readLocalDownloads(podcastId));
  }, [podcastId, queueDoneIds.length]);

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
