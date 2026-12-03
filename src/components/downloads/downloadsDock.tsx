'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Coffee,
  Download,
  ExternalLink,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CoffeeButton } from '@/components/coffeeButton';
import { cn } from '@/lib/utils';
import {
  summariseQueue,
  useDownloadQueue,
  type QueueItem,
  type QueueSummary,
} from '@/lib/downloadQueue/store';
import { openInNewTab, startDownloadQueue } from '@/lib/downloadQueue/runner';
import { saveReadyFile } from '@/lib/downloadQueue/readyFiles';
import {
  chooseSaveFolder,
  isFolderSaveSupported,
  useSaveFolder,
} from '@/lib/downloadQueue/folder';

const ProgressRing = ({ percent, done }: { percent: number; done: boolean }) => {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="shrink-0 -rotate-90"
    >
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        strokeWidth="4"
        className="stroke-muted"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        className={cn(
          'transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none',
          done ? 'stroke-green-500' : 'stroke-primary',
        )}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - percent / 100)}
      />
    </svg>
  );
};

export const describeQueue = (summary: QueueSummary, paused: boolean) => {
  const countable =
    summary.done + summary.ready + summary.queued + summary.downloading;
  if (summary.active) {
    if (paused) return `Paused · ${summary.queued} waiting`;
    const position = `Downloading ${Math.min(summary.done + summary.ready + 1, countable)} of ${countable}`;
    // Hide "0%" while the first file's size is still unknown.
    return summary.percent > 0 ? `${position} · ${summary.percent}%` : position;
  }
  const parts: string[] = [];
  if (summary.done) {
    parts.push(
      summary.needsOpen || summary.failed
        ? `${summary.done} saved`
        : `All ${summary.done} downloaded`,
    );
  }
  if (summary.ready) parts.push(`${summary.ready} ready to save`);
  if (summary.needsOpen) parts.push(`${summary.needsOpen} to open in a new tab`);
  if (summary.failed) parts.push(`${summary.failed} failed`);
  return parts.join(' · ') || 'Downloads';
};

const statusText = (item: QueueItem) => {
  switch (item.status) {
    case 'queued':
      return 'Waiting';
    case 'downloading':
      return item.progress === null
        ? 'Downloading…'
        : `Downloading · ${Math.round(item.progress * 100)}%`;
    case 'done':
      return 'Downloaded';
    case 'ready':
      return 'Ready · tap Save';
    case 'needsOpen':
      return item.openedAt ? 'Opened in a new tab' : 'Opens in a new tab';
    case 'failed':
      return 'Failed: the publisher didn’t respond';
  }
};

const QueueRow = ({ item }: { item: QueueItem }) => {
  const { retry, remove } = useDownloadQueue.getState();
  const showBar = item.status === 'downloading' || item.status === 'done';
  return (
    <li className="flex flex-col gap-2 border-b border-border/60 px-4 py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={item.title}>
            {item.title}
          </p>
          <p
            className={cn(
              'truncate text-xs',
              item.status === 'done' && 'text-green-600 dark:text-green-400',
              item.status === 'failed' && 'text-destructive',
              item.status !== 'done' &&
                item.status !== 'failed' &&
                'text-muted-foreground',
            )}
          >
            {statusText(item)} · {item.podcastName}
          </p>
        </div>
        {item.status === 'failed' && (
          <Button
            size="sm"
            variant="outline"
            className="h-9 rounded-full border-destructive/40 text-destructive"
            onClick={() => retry(item.key)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        )}
        {item.status === 'ready' && (
          <Button
            size="sm"
            className="h-9 rounded-full"
            onClick={() => void saveReadyFile(item)}
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </Button>
        )}
        {item.status === 'needsOpen' && (
          <Button
            size="sm"
            variant="secondary"
            className="h-9 rounded-full"
            onClick={() => openInNewTab(item)}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {item.openedAt ? 'Open again' : 'Open'}
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0 rounded-full text-muted-foreground"
          aria-label={
            item.status === 'downloading'
              ? `Cancel ${item.title}`
              : `Remove ${item.title} from Downloads`
          }
          onClick={() => remove(item.key)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      {showBar && (
        <div
          role="progressbar"
          aria-label={`${item.title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            item.progress === null ? undefined : Math.round(item.progress * 100)
          }
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none',
              item.status === 'done' ? 'bg-green-500' : 'bg-primary',
              item.progress === null &&
                item.status === 'downloading' &&
                'w-1/3 animate-pulse',
            )}
            style={
              item.progress === null && item.status === 'downloading'
                ? undefined
                : { width: `${Math.round((item.progress ?? 0) * 100)}%` }
            }
          />
        </div>
      )}
      {item.status === 'ready' && (
        <p className="text-xs text-muted-foreground">
          Tap Save, then choose Save to Files.
        </p>
      )}
      {item.status === 'needsOpen' && (
        <p className="text-xs text-muted-foreground">
          This publisher blocks downloads in the browser. Open it in a new tab,
          then use the ⋮ menu (or Share › Save to Files on iPhone) to save it.
          The{' '}
          <Link href="/download" className="underline underline-offset-2">
            desktop app
          </Link>{' '}
          downloads these directly.
        </p>
      )}
    </li>
  );
};

const ThanksCard = ({ done }: { done: number }) => (
  <div className="mx-4 mb-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
    <p className="flex items-center gap-2 text-sm font-semibold">
      <Check className="h-4 w-4" aria-hidden="true" />
      {done === 1 ? 'Downloaded.' : `All ${done} downloaded.`}
    </p>
    <p className="mt-1 flex items-start gap-2 text-sm">
      <Coffee className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      PodcastToMp3 is free and run by one person. A coffee keeps it that way.
    </p>
    <div className="mt-3 flex items-center gap-3">
      <CoffeeButton />
      <Button
        size="sm"
        variant="ghost"
        className="h-9"
        onClick={() => useDownloadQueue.getState().dismissThanks()}
      >
        Not now
      </Button>
    </div>
  </div>
);

export const DownloadsDock = () => {
  const [mounted, setMounted] = useState(false);
  const items = useDownloadQueue((state) => state.items);
  const folder = useSaveFolder((state) => state.folder);
  const paused = useDownloadQueue((state) => state.paused);
  const expanded = useDownloadQueue((state) => state.expanded);
  const batchId = useDownloadQueue((state) => state.batchId);
  const thanksDismissedForBatch = useDownloadQueue(
    (state) => state.thanksDismissedForBatch,
  );
  const { setExpanded, pause, resume, clearFinished } =
    useDownloadQueue.getState();
  const [announcement, setAnnouncement] = useState('');
  const previous = useRef<QueueSummary | null>(null);

  useEffect(() => {
    setMounted(true);
    return startDownloadQueue();
  }, []);

  const summary = summariseQueue(items);

  // Announce progress for screen readers, and open the panel once when a
  // multi-episode batch finishes so the result (and any Open buttons) show.
  useEffect(() => {
    const before = previous.current;
    previous.current = summary;
    if (!before) return;
    if (summary.done > before.done && summary.current) {
      setAnnouncement(`Downloaded ${summary.done} of ${summary.total}`);
    }
    if (before.active && !summary.active) {
      setAnnouncement(describeQueue(summary, false));
      // Open the list for a batch, or so iPhone users can tap Save.
      if (summary.total > 1 || summary.ready > 0) setExpanded(true);
    }
  }, [summary, setExpanded]);

  if (!mounted || items.length === 0) return null;

  const showThanks =
    !summary.active &&
    summary.ready === 0 &&
    summary.done > 0 &&
    thanksDismissedForBatch !== batchId;
  const label = describeQueue(summary, paused);
  const finishedCount = summary.done + summary.needsOpen + summary.failed;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 sm:justify-end sm:px-6"
      style={{
        bottom:
          'calc(1rem + var(--mini-player-height, 0px) + var(--selection-bar-height, 0px) + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {expanded ? (
        <section
          aria-label="Downloads"
          className="pointer-events-auto flex max-h-[min(70vh,560px)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-background text-left shadow-2xl"
        >
          <header className="flex items-center gap-3 border-b border-border px-4 py-3">
            <ProgressRing
              percent={summary.active ? summary.percent : 100}
              done={!summary.active}
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">Downloads</h2>
              <p className="truncate text-xs text-muted-foreground">{label}</p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="h-10 w-10 rounded-full"
              aria-label="Minimise Downloads"
              onClick={() => setExpanded(false)}
            >
              <ChevronDown className="h-5 w-5" />
            </Button>
          </header>
          <div className="flex flex-wrap items-center gap-1 border-b border-border/60 px-2 py-1">
            {summary.active &&
              (paused ? (
                <Button size="sm" variant="ghost" className="h-10" onClick={resume}>
                  <Play className="h-4 w-4" />
                  Resume
                </Button>
              ) : (
                <Button size="sm" variant="ghost" className="h-10" onClick={pause}>
                  <Pause className="h-4 w-4" />
                  Pause all
                </Button>
              ))}
            {finishedCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-10 text-muted-foreground"
                onClick={clearFinished}
              >
                Clear finished
              </Button>
            )}
            {isFolderSaveSupported() &&
              (folder ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto h-10 max-w-[60%] text-muted-foreground"
                  onClick={() => useSaveFolder.getState().setFolder(null)}
                  title="Save to your Downloads folder instead"
                >
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span className="truncate">Saving to “{folder.name}” · Stop</span>
                </Button>
              ) : (
                summary.queued + summary.downloading > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto h-10"
                    onClick={() => void chooseSaveFolder()}
                    title="Save the rest of this batch into one folder, without a prompt per file"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Save into a folder
                  </Button>
                )
              ))}
          </div>
          <div className="overflow-y-auto">
            {showThanks && (
              <div className="pt-3">
                <ThanksCard done={summary.done} />
              </div>
            )}
            <ul>
              {items.map((item) => (
                <QueueRow key={item.key} item={item} />
              ))}
            </ul>
          </div>
          <footer className="border-t border-border/60 px-4 py-2 text-xs text-muted-foreground">
            {paused && summary.active
              ? 'Paused. Press Resume to carry on.'
              : 'Unfinished items will be waiting when you come back.'}
          </footer>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label={`Downloads: ${label}. Show list`}
          className="pointer-events-auto flex min-h-12 max-w-full items-center gap-3 rounded-full border border-border bg-background py-1.5 pl-1.5 pr-5 text-left text-sm font-medium shadow-xl"
        >
          <ProgressRing
            percent={summary.active ? summary.percent : 100}
            done={!summary.active}
          />
          <span className="truncate">{label}</span>
          {!summary.active && (summary.failed > 0 || summary.needsOpen > 0) && (
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-amber-500"
              aria-hidden="true"
            />
          )}
        </button>
      )}
    </div>
  );
};
