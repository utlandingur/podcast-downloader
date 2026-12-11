'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FolderOpen,
  RotateCcw,
  X,
} from 'lucide-react';
import { CoffeeButton } from '@/components/coffeeButton';
import { cn } from '@/lib/utils';
import {
  summariseQueue,
  useDownloadQueue,
  type QueueItem,
  type QueueSummary,
} from '@/lib/downloadQueue/store';
import {
  canOpenSaveListInNewTab,
  openInNewTab,
  openSaveListInNewTab,
  startDownloadQueue,
} from '@/lib/downloadQueue/runner';
import { LIVE_SAVE_LIST_PATH } from '@/lib/downloadQueue/savedByHand';
import { isIOS, saveReadyFile } from '@/lib/downloadQueue/readyFiles';
import {
  chooseSaveFolder,
  isFolderSaveSupported,
  useSaveFolder,
} from '@/lib/downloadQueue/folder';
import {
  registerQueuePanel,
  useQueuePanelPresence,
} from '@/components/podcast/queuePanelPresence';
import { pill } from '@/components/podcast/styles';

const ProgressRing = ({
  percent,
  summary,
}: {
  percent: number;
  summary: QueueSummary;
}) => {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const tone = summary.active
    ? 'stroke-brand'
    : summary.failed > 0
      ? 'stroke-danger-solid'
      : 'stroke-success-solid';
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 44 44"
      aria-hidden="true"
      className="shrink-0 -rotate-90"
    >
      <circle
        cx="22"
        cy="22"
        r={radius}
        fill="none"
        strokeWidth="4"
        className="stroke-white/20"
      />
      <circle
        cx="22"
        cy="22"
        r={radius}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        className={cn(
          'transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none',
          tone,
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
    if (summary.ready && !summary.downloading) return `${summary.ready} ready to save · ${summary.queued} waiting`;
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

const statusTone = (item: QueueItem) => {
  switch (item.status) {
    case 'done':
      return 'text-success';
    case 'failed':
      return 'text-danger';
    case 'downloading':
      return 'text-brand-strong';
    default:
      return 'text-ink-muted';
  }
};

const BlockedNote = ({ several = false }: { several?: boolean }) => (
  <>
    {several
      ? 'These publishers block downloads from other websites. Open all lists them on one page, with how to save each in your browser. The '
      : "This publisher blocks downloads from other websites. Press Open: the page that opens shows how to save it in your browser. The "}
    <Link href="/download" className="text-brand-strong underline underline-offset-2">
      desktop app
    </Link>{' '}
    downloads these directly.
  </>
);

const QueueRow = ({
  item,
  showNote = true,
}: {
  item: QueueItem;
  /** Off when the group explains blocked episodes once for all of them. */
  showNote?: boolean;
}) => {
  const { retry, remove } = useDownloadQueue.getState();
  const showBar =
    item.status === 'downloading' ||
    item.status === 'done' ||
    item.status === 'queued';
  const percent =
    item.status === 'done' ? 100 : Math.round((item.progress ?? 0) * 100);
  const indeterminate = item.status === 'downloading' && item.progress === null;
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0">
      <div className="flex items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <p
            className="m-0 truncate text-sm font-semibold text-ink"
            title={item.title}
          >
            {item.title}
          </p>
          <p className={cn('m-0 truncate text-xs', statusTone(item))}>
            {statusText(item)}
            <span className="text-ink-muted"> · {item.podcastName}</span>
          </p>
        </div>
        {item.status === 'failed' && (
          <button
            type="button"
            className={cn(pill.danger, 'h-10 px-3.5 text-sm')}
            onClick={() => retry(item.key)}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        )}
        {item.status === 'ready' && (
          <button
            type="button"
            className={cn(pill.primary, 'min-h-10 px-4 text-sm')}
            onClick={() => void saveReadyFile(item)}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
        )}
        {item.status === 'needsOpen' && (
          <button
            type="button"
            className={cn(pill.tint, 'h-10 px-4 text-sm')}
            onClick={() => openInNewTab(item)}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            {item.openedAt ? 'Open again' : 'Open'}
          </button>
        )}
        <button
          type="button"
          className="-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label={
            item.status === 'downloading'
              ? `Cancel ${item.title}`
              : `Remove ${item.title} from Downloads`
          }
          onClick={() => remove(item.key)}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {showBar && (
        <div
          role="progressbar"
          aria-label={`${item.title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={indeterminate ? undefined : percent}
          className="h-1.5 w-full overflow-hidden rounded-full bg-line"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none',
              item.status === 'done' ? 'bg-success-solid' : 'bg-brand',
              indeterminate && 'w-1/3 animate-pulse',
            )}
            style={indeterminate ? undefined : { width: `${percent}%` }}
          />
        </div>
      )}
      {item.status === 'ready' && (
        <p className="m-0 text-xs leading-[1.45] text-ink-muted">
          Tap Save, then choose Save to Files.
        </p>
      )}
      {item.status === 'needsOpen' && showNote && (
        <p className="m-0 text-xs leading-[1.45] text-ink-muted">
          <BlockedNote />
        </p>
      )}
    </li>
  );
};

type GroupProps = {
  title: string;
  items: QueueItem[];
  action?: {
    label: string;
    ariaLabel: string;
    onClick: () => void;
    /** A next step (tinted pill) rather than a tidy-up (plain text). */
    primary?: boolean;
    icon?: React.ReactNode;
  };
  /** Shows only the heading, with a Show button. */
  folded?: boolean;
  onUnfold?: () => void;
  /** Shown once under the heading instead of on every blocked row. */
  note?: React.ReactNode;
};

/** One state's items (Needs you, Downloading, Waiting, Downloaded). */
const QueueGroup = ({ title, items, action, folded, onUnfold, note }: GroupProps) => {
  const headingId = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <div className="flex min-h-10 items-center gap-2 border-b border-line">
        <h3
          id={headingId}
          className="m-0 flex-1 text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted"
        >
          {title} <span className="font-normal">({items.length})</span>
        </h3>
        {folded && onUnfold && (
          <button
            type="button"
            className={cn(pill.text, 'min-h-10 px-2 text-[13px]')}
            onClick={onUnfold}
            aria-label={`Show ${items.length} ${title.toLowerCase()} episodes`}
          >
            Show
          </button>
        )}
        {action && (
          <button
            type="button"
            className={
              action.primary
                ? cn(pill.tint, 'my-1 min-h-10 px-3.5 text-[13px]')
                : cn(pill.text, 'min-h-10 px-2 text-[13px] text-ink-muted')
            }
            onClick={action.onClick}
            aria-label={action.ariaLabel}
          >
            {action.icon}
            {action.label}
          </button>
        )}
      </div>
      {note && !folded && (
        <p className="m-0 pt-2 text-xs leading-[1.45] text-ink-muted">{note}</p>
      )}
      {!folded && (
        <ul className="m-0 flex list-none flex-col p-0">
          {items.map((item) => (
            <QueueRow key={item.key} item={item} showNote={!note} />
          ))}
        </ul>
      )}
    </section>
  );
};

const ThanksCard = ({ done }: { done: number }) => (
  <div
    role="status"
    className="flex flex-col gap-2.5 rounded-[14px] border border-coffee-border bg-coffee-surface p-4"
  >
    <p className="m-0 text-[15px] font-semibold text-ink">
      {done === 1 ? 'Downloaded.' : `All ${done} downloaded.`}
    </p>
    <p className="m-0 text-sm leading-normal text-coffee-ink">
      PodcastToMp3 is free and run by one person. A coffee keeps it that way.
    </p>
    <div className="flex flex-wrap items-center gap-2">
      <CoffeeButton />
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-full px-2.5 text-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        onClick={() => useDownloadQueue.getState().dismissThanks()}
      >
        Not now
      </button>
    </div>
  </div>
);

type ContentsProps = {
  headingId: string;
  /** Close / minimise control for the floating dock and the bottom sheet. */
  onClose?: () => void;
  closeIcon?: 'chevron' | 'x';
  closeLabel?: string;
  headingClassName?: string;
};

/** Everything inside a Downloads card: heading, summary, items, footnote. */
const QueueContents = ({
  headingId,
  onClose,
  closeIcon = 'chevron',
  closeLabel = 'Minimise Downloads',
  headingClassName,
}: ContentsProps) => {
  const router = useRouter();
  const items = useDownloadQueue((state) => state.items);
  const paused = useDownloadQueue((state) => state.paused);
  const batchId = useDownloadQueue((state) => state.batchId);
  const thanksDismissedForBatch = useDownloadQueue(
    (state) => state.thanksDismissedForBatch,
  );
  const folder = useSaveFolder((state) => state.folder);
  const { pause, resume, clearDone, cancelPending, clearAll } =
    useDownloadQueue.getState();
  // "Cancel all" asks once, in place: the first tap turns it into the question.
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const summary = summariseQueue(items);
  const label = describeQueue(summary, paused);
  const pendingCount = summary.queued + summary.downloading;
  useEffect(() => {
    if (!confirmCancel) return;
    const timer = window.setTimeout(() => setConfirmCancel(false), 5000);
    return () => window.clearTimeout(timer);
  }, [confirmCancel]);
  useEffect(() => {
    if (!summary.active) setConfirmCancel(false);
  }, [summary.active]);

  const needsYou = items.filter(
    (item) =>
      item.status === 'failed' ||
      item.status === 'needsOpen' ||
      item.status === 'ready',
  );
  const toOpen = needsYou.filter((item) => item.status === 'needsOpen').length;
  const opensNewTab = toOpen >= 2 && canOpenSaveListInNewTab();
  const downloading = items.filter((item) => item.status === 'downloading');
  const waiting = items.filter((item) => item.status === 'queued');
  const done = items.filter((item) => item.status === 'done');
  // While others are still going, a long Downloaded list folds away.
  const foldDone = summary.active && done.length > 3 && !showDone;
  const showThanks =
    !summary.active &&
    summary.ready === 0 &&
    summary.done > 0 &&
    thanksDismissedForBatch !== batchId;
  const showFolder =
    isFolderSaveSupported() &&
    (!!folder || summary.queued + summary.downloading > 1);

  const footnote =
    paused && summary.active
      ? 'Paused. Press Resume all to carry on.'
      : isIOS()
        ? 'Keep this tab open while downloading: iPhone pauses downloads in the background.'
        : "Files save in the publisher's format (usually MP3). Unfinished ones wait here if you leave.";

  const clearingNote = "Clearing the list doesn't delete saved files.";

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2
            id={headingId}
            className={cn('m-0 flex-1 text-[17px] font-semibold text-ink', headingClassName)}
          >
            Downloads
          </h2>
          {summary.active && !confirmCancel && (
            <button
              type="button"
              className={pill.text}
              onClick={paused ? resume : pause}
            >
              {paused ? 'Resume all' : 'Pause all'}
            </button>
          )}
          {summary.active && (
            <button
              type="button"
              className={cn(pill.text, confirmCancel ? 'text-danger' : 'text-ink-muted')}
              onClick={() => {
                if (!confirmCancel) {
                  setConfirmCancel(true);
                  return;
                }
                setConfirmCancel(false);
                cancelPending();
              }}
            >
              {confirmCancel
                ? `Cancel ${pendingCount === 1 ? 'download' : `${pendingCount} downloads`}?`
                : 'Cancel all'}
            </button>
          )}
          {!summary.active && (
            <button
              type="button"
              className={cn(pill.text, 'text-ink-muted')}
              onClick={clearAll}
            >
              Clear all
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink transition-colors hover:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              aria-label={closeLabel}
              onClick={onClose}
            >
              {closeIcon === 'x' ? (
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        <p className="m-0 text-[13px] text-ink-muted">{label}</p>
      </div>
      {showFolder && (
        <div className="-my-2 flex flex-wrap items-center gap-x-2">
          {showFolder &&
            (folder ? (
              <button
                type="button"
                className={cn(pill.text, 'max-w-full px-0 text-ink-muted')}
                onClick={() => useSaveFolder.getState().setFolder(null)}
                title="Save to your Downloads folder instead"
              >
                <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Saving to “{folder.name}” · Stop</span>
              </button>
            ) : (
              <button
                type="button"
                className={cn(pill.text, 'px-0')}
                onClick={() => void chooseSaveFolder()}
                title="Save the rest of this batch into one folder, without a prompt per file"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                Save into a folder
              </button>
            ))}
        </div>
      )}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1">
        {showThanks && <ThanksCard done={summary.done} />}
        <QueueGroup
          title="Needs you"
          items={needsYou}
          action={
            toOpen >= 2
              ? {
                  label: `Open all (${toOpen})`,
                  ariaLabel: `Open all (${toOpen}) on one page${opensNewTab ? ', opens in a new tab' : ''}`,
                  onClick: () => {
                    if (opensNewTab && canOpenSaveListInNewTab()) openSaveListInNewTab();
                    else router.push(LIVE_SAVE_LIST_PATH);
                  },
                  primary: true,
                  icon: <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />,
                }
              : undefined
          }
          note={toOpen >= 2 ? <BlockedNote several /> : undefined}
        />
        <QueueGroup title="Downloading" items={downloading} />
        <QueueGroup
          title="Waiting"
          items={waiting}
          action={{
            label: 'Remove all',
            ariaLabel: 'Remove all waiting episodes',
            onClick: () => {
              const { remove } = useDownloadQueue.getState();
              for (const item of waiting) remove(item.key);
            },
          }}
        />
        <QueueGroup
          title="Downloaded"
          items={done}
          folded={foldDone}
          onUnfold={() => setShowDone(true)}
          action={{
            label: 'Clear',
            ariaLabel: 'Clear downloaded episodes from this list',
            onClick: clearDone,
          }}
        />
      </div>
      <p className="m-0 border-t border-line pt-3 text-[13px] leading-normal text-ink-muted">
        {footnote} {clearingNote}
      </p>
    </>
  );
};

/**
 * Downloads as a side card (the podcast page on wide screens). While it's on
 * screen the floating dock steps aside there, so there's one queue in view.
 */
export const QueuePanel = ({ className }: { className?: string }) => {
  const [mounted, setMounted] = useState(false);
  const hasItems = useDownloadQueue((state) => state.items.length > 0);
  const headingId = useId();

  useEffect(() => {
    setMounted(true);
    return registerQueuePanel();
  }, []);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex-col gap-3.5 rounded-ds-lg border border-line bg-surface p-[18px]',
        className,
      )}
    >
      {mounted && hasItems ? (
        <QueueContents headingId={headingId} />
      ) : (
        <>
          <h2 id={headingId} className="m-0 text-[17px] font-semibold text-ink">
            Downloads
          </h2>
          <p className="m-0 text-sm leading-normal text-ink-muted">
            Episodes you download line up here and save one at a time, so you
            can keep browsing.
          </p>
          <p className="m-0 border-t border-line pt-3 text-[13px] leading-normal text-ink-muted">
            Files save in the publisher&apos;s format (usually MP3). Unfinished
            items will be waiting when you come back.
          </p>
        </>
      )}
    </section>
  );
};

export const DownloadsDock = () => {
  const [mounted, setMounted] = useState(false);
  // A save list in another tab must never start a second worker.
  const searchParams = useSearchParams();
  const onSavePage = (usePathname() ?? '').startsWith('/open-audio');
  const standaloneSavePage = onSavePage && searchParams?.get('queue') !== 'live';
  const items = useDownloadQueue((state) => state.items);
  const paused = useDownloadQueue((state) => state.paused);
  const expanded = useDownloadQueue((state) => state.expanded);
  const panelOnScreen = useQueuePanelPresence((state) => state.count > 0);
  const { setExpanded } = useDownloadQueue.getState();
  const [announcement, setAnnouncement] = useState('');
  const previous = useRef<QueueSummary | null>(null);
  const headingId = useId();
  const pillRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  // Set when the list was opened from the pill, so focus moves into it and
  // comes back on close. (A finished batch opens it without taking focus.)
  const openedByUser = useRef(false);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (expanded) {
      if (openedByUser.current) sheetRef.current?.focus();
      openedByUser.current = false;
      // Escape closes the list (the sheet on phones, the card elsewhere).
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        returnFocus.current = Boolean(
          sheetRef.current?.contains(document.activeElement),
        );
        setExpanded(false);
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
    if (returnFocus.current) pillRef.current?.focus();
    returnFocus.current = false;
  }, [expanded, setExpanded]);

  const close = () => {
    returnFocus.current = Boolean(
      sheetRef.current?.contains(document.activeElement),
    );
    setExpanded(false);
  };

  const leftSavePage = useRef(false);
  useEffect(() => {
    setMounted(true);
    if (standaloneSavePage) {
      leftSavePage.current = true;
      return;
    }
    if (!leftSavePage.current) return startDownloadQueue();
    // Left the save page in its tab: pick up changes made elsewhere first.
    leftSavePage.current = false;
    let stop = () => {};
    let cancelled = false;
    void Promise.resolve(useDownloadQueue.persist.rehydrate()).then(() => {
      if (!cancelled) stop = startDownloadQueue();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [standaloneSavePage]);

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
      // Open the list when a batch finishes. A single episode keeps its
      // Save button on its own row, so no sheet needs to cover the page.
      if (summary.total > 1) setExpanded(true);
    }
  }, [summary, setExpanded]);

  if (!mounted || onSavePage || items.length === 0) return null;

  const label = describeQueue(summary, paused);
  const needsAttention =
    !summary.active && (summary.failed > 0 || summary.needsOpen > 0);
  // Pill: short title, with progress and anything needing a look underneath.
  const countable =
    summary.done + summary.ready + summary.queued + summary.downloading;
  const waitingToSave = summary.ready > 0 && !summary.downloading && summary.queued > 0;
  const pillTitle = summary.active
    ? paused
      ? 'Paused'
      : waitingToSave
        ? 'Save to continue'
        : `Downloading ${Math.min(summary.done + summary.ready + 1, countable)} of ${countable}`
    : summary.done > 0
      ? needsAttention
        ? `${summary.done} saved`
        : `All ${summary.done} downloaded`
      : summary.ready > 0
        ? `${summary.ready} ready to save`
        : needsAttention
          ? 'Needs a look'
          : 'Downloads';
  const pillSub =
    [
      summary.active &&
        (paused || waitingToSave
          ? `${summary.queued} waiting`
          : summary.percent > 0 && `${summary.percent}%`),
      !summary.active && summary.done > 0 && summary.ready > 0 &&
        `${summary.ready} ready to save`,
      summary.failed > 0 && `${summary.failed} failed`,
      summary.needsOpen > 0 && `${summary.needsOpen} to open`,
    ]
      .filter(Boolean)
      .join(' · ') || 'Show list';

  return (
    <>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {expanded && (
        // Phones: the list is a bottom sheet over a scrim.
        <button
          type="button"
          aria-label="Close downloads"
          tabIndex={-1}
          className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.55)] sm:hidden"
          onClick={close}
        />
      )}
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 flex justify-center px-3 sm:justify-end sm:px-6',
          expanded ? 'z-50 sm:z-40' : 'z-40',
          panelOnScreen && 'lg:hidden',
        )}
        style={{
          bottom:
            'calc(0.75rem + var(--mini-player-height, 0px) + var(--selection-bar-height, 0px) + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {expanded ? (
          <section
            ref={sheetRef}
            tabIndex={-1}
            aria-labelledby={headingId}
            className="pointer-events-auto outline-none fixed inset-x-0 bottom-0 flex max-h-[85dvh] flex-col gap-3 rounded-t-ds-xl border border-line bg-surface px-4 pb-[calc(1.125rem+env(safe-area-inset-bottom,0px))] pt-2.5 text-left shadow-float sm:static sm:max-h-[min(70vh,560px)] sm:w-full sm:max-w-md sm:rounded-ds-lg sm:p-[18px]"
          >
            <span
              aria-hidden="true"
              className="h-[5px] w-10 shrink-0 self-center rounded-full bg-line-strong sm:hidden"
            />
            <QueueContents
              headingId={headingId}
              onClose={close}
              headingClassName="text-xl sm:text-[17px]"
            />
          </section>
        ) : (
          <button
            ref={pillRef}
            type="button"
            onClick={() => {
              openedByUser.current = true;
              setExpanded(true);
            }}
            aria-label={`Downloads: ${label}. Show list`}
            aria-expanded={false}
            className="pointer-events-auto flex min-h-14 w-full items-center gap-3 rounded-full bg-inverse py-2 pl-2 pr-2.5 text-left text-on-inverse shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:w-auto sm:max-w-[420px]"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
              <ProgressRing
                percent={summary.active ? summary.percent : 100}
                summary={summary}
              />
              <ArrowDown
                aria-hidden="true"
                className="absolute h-4 w-4"
                strokeWidth={2.4}
              />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[15px] font-semibold">
                {pillTitle}
              </span>
              <span className="truncate text-[13px] text-ink-on-dark-muted">
                {pillSub}
              </span>
            </span>
            {needsAttention && (
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-coffee"
                aria-hidden="true"
              />
            )}
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10"
            >
              <ChevronUp className="h-[18px] w-[18px]" />
            </span>
          </button>
        )}
      </div>
    </>
  );
};
