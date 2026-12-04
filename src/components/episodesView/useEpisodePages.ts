'use client';
import { useCallback, useMemo, useState } from 'react';
import {
  keepPreviousData,
  useInfiniteQuery,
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

/** A show's episodes, fetched a page at a time and shown as one growing list. */
export const useEpisodePages = ({
  podcastId,
  episodeCount,
  downloadedIds,
}: Options) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTermState] = useState('');
  const [isAscending, setIsAscendingState] = useState(false);
  const [showDownloaded, setShowDownloadedState] = useState(true);
  const perPage = DEFAULT_PER_PAGE;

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

  const {
    data,
    isPending,
    isFetching,
    isFetchingNextPage,
    isError,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['episodePages', podcastId, baseQuery, perPage, episodeCount],
    queryFn: ({ pageParam }) =>
      getEpisodePage(
        podcastId,
        { ...baseQuery, page: pageParam, perPage },
        episodeCount,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.items.length > 0 && last.page * last.perPage < last.total
        ? last.page + 1
        : undefined,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });

  const pages = useMemo(() => data?.pages ?? [], [data]);
  // The latest page knows the total best (it may have reached the end).
  const lastPage = pages[pages.length - 1];
  const total = lastPage?.total ?? 0;

  const downloadedSet = useMemo(() => new Set(downloaded), [downloaded]);
  const markDownloaded = useCallback(
    (episode: PodcastEpisodeV2): PodcastEpisodeV2 =>
      downloadedSet.has(String(episode.id))
        ? { ...episode, downloadState: DownloadState.Downloaded }
        : episode,
    [downloadedSet],
  );

  const episodesToDisplay = useMemo<EpisodeListItem[]>(() => {
    const seen = new Set<number>();
    const items: EpisodeListItem[] = [];
    for (const { items: episodes } of pages) {
      for (const episode of episodes) {
        if (seen.has(episode.id)) continue;
        seen.add(episode.id);
        items.push({ episode: markDownloaded(episode) });
      }
    }
    return items;
  }, [pages, markDownloaded]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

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
    setSearchTerm: setSearchTermState,
    isAscending,
    setIsAscending: setIsAscendingState,
    showDownloaded,
    setShowDownloaded: setShowDownloadedState,
    perPage,
    total,
    capped: lastPage?.capped ?? false,
    episodesToDisplay,
    /** More episodes match than are loaded. */
    hasMore: Boolean(hasNextPage),
    loadMore,
    isLoadingMore: isFetchingNextPage,
    /** The last "load more" failed (the list so far stays). */
    loadMoreFailed: isFetchNextPageError,
    retry: () => void refetch(),
    /** No episodes have arrived yet. */
    isLoading: isPending,
    /** A new search, sort or filter is loading (the old list stays on screen). */
    isFetching: isFetching && !isFetchingNextPage,
    isError: isError && !data,
    fetchEpisodes,
  };
};
