'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { DebouncedInput } from '../ui/input';
import { EpisodeList, EpisodeListSkeleton } from '../episodeList/episodeList';
import { ArrowUpDown, Search } from 'lucide-react';
import { useEpisodesView } from './useEpisodesView';
import { getUserPodcastInfo } from '@/lib/getUserPodcastInfo';
import { QueuePanel } from '@/components/downloads/downloadsDock';
import { chip, pill } from '@/components/podcast/styles';
import type { EpisodeListItem, ToggleSelected } from '@/components/episodeList/episode';
import type { PodcastEpisodeV2 } from '@/types/podcasts';
import { PODCAST_INDEX_MAX } from '@/lib/episodePaging';
import { useDownloadQueue, type QueueInput } from '@/lib/downloadQueue/store';
import { SelectionBar, hasAcceptedBulkTerms, acceptBulkTerms } from './selectionBar';
import { formatEpisodeFilename } from '@/lib/formatEpisodeFilename';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useUserStore } from '@/hooks/useUserStore';

export type EpisodesHeaderHelpers = {
  /** Shown episodes out since the visitor last opened this show. */
  newCount: number;
  selectNew: () => void;
};

type Props = {
  podcastName: string;
  podcastId: string;
  podcastImage?: string;
  /** The show's own episode count (from its feed record). */
  episodeCount?: number;
  isLoggedIn: boolean;
  /** Show header, given helpers for its "Select N new" action. */
  renderHeader?: (helpers: EpisodesHeaderHelpers) => ReactNode;
};

// Default number of episodes pre-filled for bulk download. Kept small to avoid
// overwhelming users or the UI with very large initial batches.
const BULK_DOWNLOAD_LIMIT = 10;
// Hard upper safety cap on bulk downloads to avoid very large multi-download
// operations that could strain browser, network, or backend resources.
const BULK_DOWNLOAD_MAX = 100;
// Batches bigger than this (by the publisher's declared sizes) ask first.
const LARGE_BATCH_BYTES = 500_000_000;

export const EpisodesView = ({
  podcastName,
  podcastId,
  podcastImage,
  episodeCount = 0,
  renderHeader,
}: Props) => {
  const {
    searchTerm,
    setSearchTerm,
    isAscending,
    setIsAscending,
    showDownloaded,
    setShowDownloaded,
    episodesToDisplay,
    isLoading,
    isFetching,
    isError,
    perPage,
    total,
    capped,
    hasMore,
    loadMore,
    isLoadingMore,
    loadMoreFailed,
    retry,
    fetchEpisodes,
  } = useEpisodesView(podcastId, episodeCount);

  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const maxBulkCount = Math.min(BULK_DOWNLOAD_MAX, total);
  const defaultBulkCount =
    maxBulkCount > 0 ? Math.min(BULK_DOWNLOAD_LIMIT, maxBulkCount) : 0;
  const [bulkCountInput, setBulkCountInput] = useState(
    defaultBulkCount ? `${defaultBulkCount}` : '',
  );

  useEffect(() => {
    if (!bulkDialogOpen) {
      setBulkCountInput(defaultBulkCount ? `${defaultBulkCount}` : '');
    }
  }, [bulkDialogOpen, defaultBulkCount]);

  // Selected episodes, kept with their details so a selection can span pages.
  const [selected, setSelected] = useState<ReadonlyMap<number, PodcastEpisodeV2>>(
    () => new Map(),
  );
  const selectedIds = useMemo(() => new Set(selected.keys()), [selected]);
  const clearSelection = useCallback(() => setSelected(new Map()), []);
  const selectEpisodes = useCallback((episodes: PodcastEpisodeV2[]) => {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const episode of episodes) {
        if (next.size >= BULK_DOWNLOAD_MAX) break;
        next.set(episode.id, episode);
      }
      return next;
    });
  }, []);

  // Shift-click ticks (or unticks) every row between the last click and this
  // one, matching the clicked row's new state.
  const anchorRef = useRef<number | null>(null);
  useEffect(() => {
    anchorRef.current = null;
  }, [podcastId]);
  const toggleSelected = useCallback<ToggleSelected>(
    (id, { range }) => {
      const rows = episodesToDisplay.map(({ episode }) => episode);
      const index = rows.findIndex((episode) => episode.id === id);
      if (index === -1) return;
      const anchorIndex =
        range && anchorRef.current !== null
          ? rows.findIndex((episode) => episode.id === anchorRef.current)
          : -1;
      const span =
        anchorIndex === -1
          ? [rows[index]]
          : rows.slice(
              Math.min(anchorIndex, index),
              Math.max(anchorIndex, index) + 1,
            );
      anchorRef.current = id;
      setSelected((prev) => {
        const select = !prev.has(id);
        const next = new Map(prev);
        for (const episode of span) {
          if (!select) next.delete(episode.id);
          else if (next.size < BULK_DOWNLOAD_MAX || next.has(episode.id)) {
            next.set(episode.id, episode);
          }
        }
        return next;
      });
    },
    [episodesToDisplay],
  );
  // Opening a podcast clears its "new episodes" badge in the library. Note
  // when they last looked first, so this visit can still mark what's NEW.
  const hasUser = useUserStore((state) => Boolean(state.user));
  const [lastSeenAt, setLastSeenAt] = useState<number | null>(null);
  useEffect(() => {
    if (!hasUser) return;
    const info = getUserPodcastInfo(
      podcastId,
      useUserStore.getState().user?.info,
    );
    const seen = info?.last_seen_at
      ? new Date(info.last_seen_at as unknown as string).getTime()
      : NaN;
    setLastSeenAt(Number.isFinite(seen) ? seen : null);
    void useUserStore.getState().markPodcastSeen(podcastId);
  }, [hasUser, podcastId]);

  // Changing podcast starts a fresh selection.
  useEffect(() => clearSelection(), [podcastId, clearSelection]);

  const toQueueInput = useCallback(
    ({ episode }: EpisodeListItem): QueueInput => ({
      podcastId,
      podcastName,
      episodeId: episode.id.toString(),
      title: episode.title,
      url: episode.episodeUrl,
      filename: formatEpisodeFilename({
        podcastName,
        episodeNumber: episode.episodeNumber,
        episodeTitle: episode.title,
      }),
      sizeBytes: episode.sizeBytes,
    }),
    [podcastId, podcastName],
  );

  const selectedItems = useMemo<EpisodeListItem[]>(
    () => Array.from(selected.values(), (episode) => ({ episode })),
    [selected],
  );

  const addToDownloads = (items: EpisodeListItem[]): boolean => {
    if (items.length === 0) return false;
    const totalBytes = items.reduce(
      (sum, { episode }) => sum + (episode.sizeBytes ?? 0),
      0,
    );
    if (
      totalBytes > LARGE_BATCH_BYTES &&
      !window.confirm(
        `These ${items.length} episodes add up to about ${Math.round(
          totalBytes / 1_000_000,
        )} MB. Download them anyway?`,
      )
    ) {
      return false;
    }
    const queue = useDownloadQueue.getState();
    queue.enqueue(items.map(toQueueInput));
    if (items.length > 1) queue.setExpanded(true);
    return true;
  };

  const selectAllShown = () =>
    selectEpisodes(episodesToDisplay.map(({ episode }) => episode));

  // Episodes out since the last visit, on any page.
  const [newEpisodes, setNewEpisodes] = useState<PodcastEpisodeV2[]>([]);
  useEffect(() => {
    setNewEpisodes([]);
    if (lastSeenAt === null) return;
    let cancelled = false;
    fetchEpisodes({
      since: lastSeenAt,
      perPage: BULK_DOWNLOAD_MAX,
      q: undefined,
      sort: 'newest',
      exclude: undefined,
    })
      .then((items) => {
        if (!cancelled) setNewEpisodes(items.map(({ episode }) => episode));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Only when the visit's cut-off is known, not on every filter change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSeenAt, podcastId]);
  const newIds = useMemo(
    () => new Set(newEpisodes.map((episode) => episode.id)),
    [newEpisodes],
  );

  const selectNew = () => selectEpisodes(newEpisodes);

  // "Season 4" chip: the newest season, when the show has more than one.
  const latestSeason = useMemo(() => {
    const seasons = new Set(
      episodesToDisplay
        .map(({ episode }) => episode.seasonNumber)
        .filter((season): season is number => !!season),
    );
    return seasons.size > 1 ? Math.max(...Array.from(seasons)) : null;
  }, [episodesToDisplay]);

  const selectSeason = async () => {
    if (latestSeason === null) return;
    try {
      const items = await fetchEpisodes({
        season: latestSeason,
        perPage: BULK_DOWNLOAD_MAX,
      });
      selectEpisodes(items.map(({ episode }) => episode));
    } catch {
      // Leave the selection as it was.
    }
  };

  const trimmedSearch = searchTerm.trim();
  const shown = episodesToDisplay.length;
  // The total can be an estimate (the show's own count) until the end.
  const pageSpan = hasMore
    ? total > shown
      ? `${shown.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')}`
      : shown.toLocaleString('en-GB')
    : null;
  const countLabel = isLoading
    ? 'Loading episodes…'
    : trimmedSearch
      ? `${total.toLocaleString('en-GB')} ${total === 1 ? 'match' : 'matches'} for “${trimmedSearch}”${pageSpan ? ` · ${pageSpan}` : ''}`
      : pageSpan
        ? `Showing ${pageSpan}`
        : `${total.toLocaleString('en-GB')} ${total === 1 ? 'episode' : 'episodes'}`;
  const cappedNote = capped
    ? `Podcast Index lists the newest ${PODCAST_INDEX_MAX.toLocaleString('en-GB')} episodes of this show.`
    : null;

  const segment = (active: boolean) =>
    cn(
      'h-[42px] px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50',
      active
        ? 'bg-inverse text-on-inverse'
        : 'bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink',
    );

  const parsedBulkCount = Number.parseInt(bulkCountInput, 10);
  const isBulkCountValid =
    Number.isFinite(parsedBulkCount) &&
    parsedBulkCount >= 1 &&
    parsedBulkCount <= maxBulkCount;

  return (
    <>
      {renderHeader?.({ newCount: newIds.size, selectNew })}
      <div className="mx-auto grid w-full max-w-page gap-7 px-4 pb-28 pt-3.5 sm:px-6 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section
          aria-label="Episodes"
          className="flex min-w-0 flex-col gap-3.5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-[1_1_220px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-ink-subtle sm:block"
              />
              <DebouncedInput
                type="search"
                autoComplete="off"
                value={searchTerm}
                disabled={isLoading}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-12 w-full rounded-ds-md border-line-strong bg-surface pl-3.5 pr-3.5 sm:h-11 sm:pl-10 text-base text-ink shadow-none placeholder:text-ink-subtle focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand sm:text-[15px] md:text-[15px]"
                placeholder="Search titles and descriptions"
                aria-label="Search episodes"
              />
            </div>
            <div
              role="group"
              aria-label="Sort"
              className="hidden overflow-hidden rounded-ds-md border border-line-strong sm:inline-flex"
            >
              <button
                type="button"
                aria-pressed={!isAscending}
                disabled={isLoading}
                className={segment(!isAscending)}
                onClick={() => setIsAscending(false)}
              >
                Newest
              </button>
              <button
                type="button"
                aria-pressed={isAscending}
                disabled={isLoading}
                className={segment(isAscending)}
                onClick={() => setIsAscending(true)}
              >
                Oldest
              </button>
            </div>
            <button
              type="button"
              aria-pressed={!showDownloaded}
              disabled={isLoading}
              onClick={() => setShowDownloaded(!showDownloaded)}
              className={cn(
                'hidden h-11 rounded-ds-md border border-line-strong px-3.5 text-sm transition-colors sm:inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50',
                showDownloaded
                  ? 'bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink'
                  : 'border-inverse bg-inverse text-on-inverse',
              )}
            >
              Hide downloaded
            </button>
          </div>

          <div className="scroll-row -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 text-sm text-ink-muted sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[-webkit-mask-image:none] sm:[mask-image:none] sm:[animation:none]">
            <span className="mr-1 hidden shrink-0 sm:inline">Select:</span>
            {newIds.size > 0 && (
              <button type="button" className={cn(chip, 'sm:hidden')} onClick={selectNew}>
                Select new
              </button>
            )}
            <button
              type="button"
              className={chip}
              onClick={selectAllShown}
              disabled={isLoading || episodesToDisplay.length === 0}
            >
              <span className="sm:hidden">{hasMore ? 'Select shown' : 'Select all'}</span>
              <span className="hidden sm:inline">All shown</span>
            </button>
            {newIds.size > 0 && (
              <button type="button" className={cn(chip, 'hidden sm:inline-flex')} onClick={selectNew}>
                New ({newIds.size})
              </button>
            )}
            {/* Phones: sort and the downloaded filter live in this chip row. */}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setIsAscending(!isAscending)}
              aria-label={isAscending ? 'Sorted oldest first. Sort newest first' : 'Sorted newest first. Sort oldest first'}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface-muted px-3.5 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:hidden"
            >
              {isAscending ? 'Oldest' : 'Newest'}
              <ArrowUpDown aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={isLoading}
              aria-pressed={!showDownloaded}
              onClick={() => setShowDownloaded(!showDownloaded)}
              className={cn(
                'inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:hidden',
                showDownloaded ? 'bg-surface-muted text-ink' : 'bg-inverse text-on-inverse',
              )}
            >
              Hide downloaded
            </button>
            {latestSeason !== null && (
              <button type="button" className={chip} onClick={selectSeason}>
                Season {latestSeason}
              </button>
            )}
            <Dialog
              open={bulkDialogOpen}
              onOpenChange={(open) => {
                setBulkDialogOpen(open);
              }}
            >
              <DialogTrigger asChild>
                <button
                  type="button"
                  className={chip}
                  disabled={isLoading || maxBulkCount === 0}
                >
                  Bulk download
                </button>
              </DialogTrigger>
              <DialogContent className="rounded-ds-xl border-line bg-surface text-ink sm:rounded-ds-xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-semibold text-ink">
                    Bulk download
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-ink-muted">
                    Download the top episodes from the current view (filters
                    applied). Max {maxBulkCount}, up to {BULK_DOWNLOAD_MAX}.
                    <br />
                    <br />
                    They&apos;re added to Downloads and saved one at a time, so
                    you can keep browsing. Any the publisher blocks will be
                    ready to open in a new tab.
                    <br />
                    <br />
                    <strong className="text-ink">
                      By using bulk download, you confirm you have found, read
                      and will respect the podcast host&apos;s terms. Personal
                      use only.
                    </strong>
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-ink" htmlFor="bulk-count">
                    How many episodes?
                  </label>
                  <Input
                    id="bulk-count"
                    type="number"
                    min={1}
                    max={maxBulkCount}
                    value={bulkCountInput}
                    onChange={(e) => setBulkCountInput(e.target.value)}
                    aria-invalid={!isBulkCountValid}
                    aria-describedby="bulk-count-error"
                    className="h-11 rounded-ds-md border-line-strong bg-surface text-base text-ink shadow-none focus-visible:border-brand focus-visible:ring-brand"
                  />
                  <p
                    id="bulk-count-error"
                    className={cn(
                      'm-0 text-xs text-danger',
                      isBulkCountValid && 'sr-only',
                    )}
                  >
                    Enter a number between 1 and {maxBulkCount}, up to{' '}
                    {BULK_DOWNLOAD_MAX}.
                  </p>
                </div>
                <DialogFooter className="gap-2">
                  <button
                    type="button"
                    className={pill.secondary}
                    onClick={() => setBulkDialogOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={pill.primary}
                    disabled={isLoading || !isBulkCountValid}
                    onClick={async () => {
                      if (!isBulkCountValid) return;
                      setBulkDialogOpen(false);
                      const requestedCount = Math.min(
                        parsedBulkCount,
                        maxBulkCount,
                      );
                      acceptBulkTerms();
                      try {
                        addToDownloads(
                          await fetchEpisodes({ perPage: requestedCount }),
                        );
                      } catch {
                        window.alert(
                          "Couldn't load those episodes. Please try again.",
                        );
                      }
                    }}
                  >
                    Add to Downloads
                  </button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            {selectedIds.size > 0 && (
              <button
                type="button"
                className="inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                onClick={clearSelection}
              >
                None
              </button>
            )}
            <span
              className="ml-auto hidden shrink-0 whitespace-nowrap pl-2 text-[13px] sm:inline"
              aria-live="polite"
            >
              {countLabel}
            </span>
          </div>

          <p className="-mt-1 text-[13px] text-ink-muted sm:hidden" aria-hidden="true">
            {countLabel}
          </p>

          {isLoading && <EpisodeListSkeleton />}
          {isError ? (
            <div className="flex flex-col items-center gap-2 rounded-ds-lg border border-dashed border-line-strong px-6 py-9 text-center">
              <p className="m-0 text-base font-semibold text-ink">
                Couldn&apos;t load episodes
              </p>
              <p className="m-0 text-sm text-ink-muted">
                The episode list didn&apos;t load. A second try usually works.
              </p>
              <button
                type="button"
                className={cn(chip, 'mt-1.5 min-h-10 px-4')}
                onClick={retry}
              >
                Try again
              </button>
            </div>
          ) : isLoading === false && !episodesToDisplay.length ? (
            <div className="flex flex-col items-center gap-2 rounded-ds-lg border border-dashed border-line-strong px-6 py-9 text-center">
              {trimmedSearch ? (
                <>
                  <p className="m-0 text-base font-semibold text-ink">
                    No episodes match “{trimmedSearch}”
                  </p>
                  <p className="m-0 text-sm text-ink-muted">
                    Searching episode titles and descriptions.
                  </p>
                  <button
                    type="button"
                    className={cn(chip, 'mt-1.5 min-h-10 px-4')}
                    onClick={() => setSearchTerm('')}
                  >
                    Clear search
                  </button>
                </>
              ) : !showDownloaded && episodeCount > 0 ? (
                <>
                  <p className="m-0 text-base font-semibold text-ink">
                    You&apos;ve downloaded every episode
                  </p>
                  <p className="m-0 text-sm text-ink-muted">
                    Downloaded episodes are hidden.
                  </p>
                  <button
                    type="button"
                    className={cn(chip, 'mt-1.5 min-h-10 px-4')}
                    onClick={() => setShowDownloaded(true)}
                  >
                    Show downloaded
                  </button>
                </>
              ) : (
                <>
                  <p className="m-0 text-base font-semibold text-ink">
                    No episodes found
                  </p>
                  <p className="m-0 text-sm text-ink-muted">
                    The publisher&apos;s feed didn&apos;t list any episodes.
                  </p>
                </>
              )}
            </div>
          ) : (
            !isLoading && (
              <>
                <EpisodeList
                  episodes={episodesToDisplay}
                  podcastId={podcastId}
                  podcastName={podcastName}
                  podcastImage={podcastImage}
                  selectedIds={selectedIds}
                  newIds={newIds}
                  onToggleSelected={toggleSelected}
                  isFetching={isFetching}
                />
                {loadMoreFailed && !isLoadingMore && (
                  <p role="alert" className="m-0 text-center text-sm text-danger">
                    Couldn&apos;t load more episodes. Press Load more to try again.
                  </p>
                )}
                {hasMore && (
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={isLoadingMore}
                    className={cn(pill.secondary, 'mx-auto mt-2 min-w-[200px] justify-center')}
                  >
                    {isLoadingMore
                      ? 'Loading…'
                      : `Load ${total > shown ? Math.min(perPage, total - shown) : perPage} more`}
                  </button>
                )}
                {cappedNote && !hasMore && (
                  <p className="text-center text-[13px] text-ink-muted">{cappedNote}</p>
                )}
              </>
            )
          )}
        </section>
        <aside aria-label="Download queue" className="hidden lg:sticky lg:top-4 lg:block">
          <QueuePanel className="flex max-h-[calc(100vh-2rem)]" />
        </aside>
      </div>
      <SelectionBar
        items={selectedItems}
        needsTerms={!hasAcceptedBulkTerms()}
        onClear={clearSelection}
        onDownload={() => {
          acceptBulkTerms();
          if (addToDownloads(selectedItems)) clearSelection();
        }}
      />
    </>
  );
};
