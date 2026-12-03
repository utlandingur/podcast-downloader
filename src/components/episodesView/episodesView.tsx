'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { DebouncedInput } from '../ui/input';
import { EpisodeList, EpisodeListSkeleton } from '../episodeList/episodeList';
import { Download, Heart, ListChecks, Lock } from 'lucide-react';
import { useEpisodesView } from './useEpisodesView';
import { useToggleFavourite } from '@/hooks/useToggleFavourite';
import { LoginPortal } from '../loginPortal';
import { Button } from '@/components/ui/button';
import type { EpisodeListItem } from '@/components/episodeList/episode';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

type Props = {
  podcastName: string;
  podcastId: string;
  podcastImage?: string;
  isLoggedIn: boolean;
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
  isLoggedIn,
}: Props) => {
  const {
    searchTerm,
    setSearchTerm,
    isAscending,
    setIsAscending,
    showDownloaded,
    setShowDownloaded,
    filteredEpisodes,
    episodesToDisplay,
    isLoading,
    totalEpisodes,
  } = useEpisodesView(podcastId);
  const { favourited, toggleFavourite } = useToggleFavourite(podcastId);

  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const maxBulkCount = Math.min(BULK_DOWNLOAD_MAX, episodesToDisplay.length);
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

  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const toggleSelected = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  // Opening a podcast clears its "new episodes" badge in the library.
  const hasUser = useUserStore((state) => Boolean(state.user));
  useEffect(() => {
    if (hasUser) void useUserStore.getState().markPodcastSeen(podcastId);
  }, [hasUser, podcastId]);

  // Changing podcast starts a fresh selection.
  useEffect(() => setSelectedIds(new Set()), [podcastId]);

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

  const selectedItems = useMemo(
    () =>
      episodesToDisplay.filter(({ episode }) => selectedIds.has(episode.id)),
    [episodesToDisplay, selectedIds],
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
    setSelectedIds(
      new Set(
        episodesToDisplay
          .slice(0, BULK_DOWNLOAD_MAX)
          .map(({ episode }) => episode.id),
      ),
    );

  const parsedBulkCount = Number.parseInt(bulkCountInput, 10);
  const isBulkCountValid =
    Number.isFinite(parsedBulkCount) &&
    parsedBulkCount >= 1 &&
    parsedBulkCount <= maxBulkCount;

  return (
    <div className={cn('flex flex-col w-[98%] px-2 sm:px-4 gap-4 max-w-[720px]')}>
      <section className="rounded-xl border border-border/60 bg-card/30 p-3 sm:p-4">
        <div className="flex flex-col gap-2">
          <div className="w-full">
            <DebouncedInput
              type="search"
              value={searchTerm}
              disabled={isLoading}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn('h-10 w-full')}
              placeholder="Search episode titles"
              aria-label="Search episode titles"
            />
          </div>
          <div className={cn('text-xs text-muted-foreground')}>
            {isLoading
              ? 'Loading episodes...'
              : `Showing ${filteredEpisodes.length} of ${totalEpisodes} episodes · ${
                  showDownloaded ? 'Including downloaded' : 'Hiding downloaded'
                }`}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filters"
          >
            <ToggleGroup
              type="single"
              size="sm"
              value={isAscending ? 'oldest' : 'newest'}
              onValueChange={(value) => {
                if (!value) return;
                setIsAscending(value === 'oldest');
              }}
              disabled={isLoading}
              aria-label="Sort order"
            >
              <ToggleGroupItem value="newest" aria-label="Sort by newest">
                Newest
              </ToggleGroupItem>
              <ToggleGroupItem value="oldest" aria-label="Sort by oldest">
                Oldest
              </ToggleGroupItem>
            </ToggleGroup>

            <ToggleGroup
              type="single"
              size="sm"
              value={showDownloaded ? 'show' : 'hide'}
              onValueChange={(value) => {
                if (!value) return;
                setShowDownloaded(value === 'show');
              }}
              disabled={isLoading}
              aria-label="Downloaded episodes visibility"
            >
              <ToggleGroupItem value="show" aria-label="Show downloaded">
                Show downloaded
              </ToggleGroupItem>
              <ToggleGroupItem value="hide" aria-label="Hide downloaded">
                Hide downloaded
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        {isLoggedIn ? (
          <Button
            size="sm"
            variant="outline"
            onClick={toggleFavourite}
            aria-pressed={favourited}
          >
            <Heart
              className={cn(
                'h-4 w-4',
                favourited ? 'fill-current text-primary' : 'text-muted-foreground',
              )}
            />
            Favourite
          </Button>
        ) : (
          <LoginPortal
            trigger={
              <Button size="sm" variant="outline">
                <Lock className="h-4 w-4" />
                Favourite
              </Button>
            }
          />
        )}

        <Button
          size="sm"
          variant="outline"
          onClick={selectAllShown}
          disabled={isLoading || episodesToDisplay.length === 0}
        >
          <ListChecks className="h-4 w-4" />
          Select all shown
        </Button>

        <Dialog
          open={bulkDialogOpen}
          onOpenChange={(open) => {
            setBulkDialogOpen(open);
          }}
        >
          <DialogTrigger asChild>
            <Button
              size="sm"
              variant="outline"
              disabled={isLoading || maxBulkCount === 0}
            >
              <Download className="h-4 w-4" />
              Bulk download
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bulk download</DialogTitle>
              <DialogDescription>
                Download the top episodes from the current view (filters
                applied). Max {maxBulkCount}, up to {BULK_DOWNLOAD_MAX}.
                <br />
                <br />
                They&apos;re added to Downloads and saved one at a time, so you
                can keep browsing. Any the publisher blocks will be ready to
                open in a new tab.
                <br />
                <br />
                <strong>
                  By using bulk download, you confirm you have found, read
                  and will respect the podcast host&apos;s terms. Personal use
                  only.
                </strong>
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="bulk-count">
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
              />
              <p
                id="bulk-count-error"
                className={cn(
                  'text-xs text-destructive',
                  isBulkCountValid && 'sr-only',
                )}
              >
                Enter a number between 1 and {maxBulkCount}, up to{' '}
                {BULK_DOWNLOAD_MAX}.
              </p>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setBulkDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={isLoading || !isBulkCountValid}
                onClick={() => {
                  if (!isBulkCountValid) return;
                  setBulkDialogOpen(false);
                  const requestedCount = Math.min(
                    parsedBulkCount,
                    maxBulkCount,
                  );
                  acceptBulkTerms();
                  addToDownloads(episodesToDisplay.slice(0, requestedCount));
                }}
              >
                Add to Downloads
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div>
        {isLoading && <EpisodeListSkeleton />}
        {isLoading === false && !filteredEpisodes.length ? (
          <div>No episodes found</div>
        ) : (
          <EpisodeList
            episodes={episodesToDisplay}
            podcastId={podcastId}
            podcastName={podcastName}
            podcastImage={podcastImage}
            selectedIds={selectedIds}
            onToggleSelected={toggleSelected}
            isLoading={isLoading}
          />
        )}
      </div>
      <SelectionBar
        items={selectedItems}
        needsTerms={!hasAcceptedBulkTerms()}
        onClear={() => setSelectedIds(new Set())}
        onDownload={() => {
          acceptBulkTerms();
          if (addToDownloads(selectedItems)) setSelectedIds(new Set());
        }}
      />
    </div>
  );
};
