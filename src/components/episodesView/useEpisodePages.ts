'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { DownloadState } from '@/components/downloadPodcastButton';
import type { EpisodeListItem } from '@/components/episodeList/episode';
import { getEpisodePage } from '@/lib/api/podcasts';
import {
  DEFAULT_PER_PAGE,
  type EpisodePageQuery,
} from '@/lib/episodePaging';
import type { PodcastEpisodeV2 } from '@/types/podcasts';

type Options = {
  podcastId: string;
  /** The show's own episode count: the total until the last page is seen. */
  episodeCount: number;
  /** Episodes this visitor already has, to mark and optionally hide. */
  downloadedIds: string[];
};

const STALE_MS = 10 * 60 * 1000;

/** A show's episodes, one server page at a time. */
export const useEpisodePages = ({
  podcastId,
  episodeCount,
  downloadedIds,
}: Options) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTermState] = useState('');
  const [isAscending, setIsAscendingState] = useState(false);
  const [showDownloaded, setShowDownloadedState] = useState(true);
  const [page, setPage] = useState(1);
  const perPage = DEFAULT_PER_PAGE;

  useEffect(() => setPage(1), [podcastId]);

  // A stable, sorted list, so the query key only changes when the ids do.
  const downloadedJoined = Array.from(new Set(downloadedIds)).sort().join(',');
  const downloaded = useMemo(
    () => (downloadedJoined ? downloadedJoined.split(',') : []),
    [downloadedJoined],
  );

  const baseQuery = useMemo<Omit<EpisodePageQuery, 'page' | 'perPage'>>(
    () => ({
      q: searchTerm.trim() || undefined,
      sort: isAscending ? 'oldest' : 'newest',
      exclude: !showDownloaded && downloaded.length ? downloaded : undefined,
    }),
    [searchTerm, isAscending, showDownloaded, downloaded],
  );

  const fetchPage = useCallback(
    (query: EpisodePageQuery) =>
      queryClient.fetchQuery({
        queryKey: ['episodePage', podcastId, query, episodeCount],
        queryFn: () => getEpisodePage(podcastId, query, episodeCount),
        staleTime: STALE_MS,
      }),
    [queryClient, podcastId, episodeCount],
  );

  const query: EpisodePageQuery = { ...baseQuery, page, perPage };
  const { data, isPending, isFetching, isError, isPlaceholderData } = useQuery({
    queryKey: ['episodePage', podcastId, query, episodeCount],
    queryFn: () => getEpisodePage(podcastId, query, episodeCount),
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  // Hiding downloads or a shorter list than expected can leave us past the end.
  useEffect(() => {
    if (!data || isPlaceholderData) return;
    if (data.items.length === 0 && page > 1) setPage(totalPages);
  }, [data, isPlaceholderData, page, totalPages]);

  const downloadedSet = useMemo(() => new Set(downloaded), [downloaded]);
  const markDownloaded = useCallback(
    (episode: PodcastEpisodeV2): PodcastEpisodeV2 =>
      downloadedSet.has(String(episode.id))
        ? { ...episode, downloadState: DownloadState.Downloaded }
        : episode,
    [downloadedSet],
  );

  const episodesToDisplay = useMemo<EpisodeListItem[]>(
    () => (data?.items ?? []).map((episode) => ({ episode: markDownloaded(episode) })),
    [data, markDownloaded],
  );

  /**
   * Episodes beyond this page, with the current search, sort and filter
   * (e.g. the newest 20 for bulk download, or every episode of a season).
   */
  const fetchEpisodes = useCallback(
    async (
      overrides: Partial<Omit<EpisodePageQuery, 'page'>> & { perPage: number },
    ): Promise<EpisodeListItem[]> => {
      const result = await fetchPage({ ...baseQuery, ...overrides, page: 1 });
      return result.items.map((episode) => ({ episode: markDownloaded(episode) }));
    },
    [fetchPage, baseQuery, markDownloaded],
  );

  return {
    searchTerm,
    setSearchTerm: (value: string) => {
      setSearchTermState(value);
      setPage(1);
    },
    isAscending,
    setIsAscending: (value: boolean) => {
      setIsAscendingState(value);
      setPage(1);
    },
    showDownloaded,
    setShowDownloaded: (value: boolean) => {
      setShowDownloadedState(value);
      setPage(1);
    },
    page,
    setPage,
    perPage,
    total,
    totalPages,
    capped: data?.capped ?? false,
    episodesToDisplay,
    /** No page has arrived yet. */
    isLoading: isPending,
    /** A new page is on its way (the previous one stays on screen). */
    isFetching,
    isError: isError && !data,
    fetchEpisodes,
  };
};
