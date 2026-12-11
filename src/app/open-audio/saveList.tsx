'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatFileSize } from '@/lib/episodeMeta';
import { useDownloadQueue, type QueueItem } from '@/lib/downloadQueue/store';
import {
  QUEUE_STORAGE_KEY,
  isOnSaveList,
  isSavedByHand,
  readStoredItems,
  requestSavedByHand,
} from '@/lib/downloadQueue/savedByHand';
import { markEpisodeDownloaded } from '@/lib/downloadQueue/markDownloaded';
import { pill } from '@/components/podcast/styles';
import { SaveLink, SaveSteps, useBrowserKind, type BrowserKind } from './saveSteps';

const DOWNTHEMALL_URL = 'https://about.downthemall.org/4.0/';

const isTouch = (kind: BrowserKind | null) =>
  kind === 'ios' || kind === 'ios-other' || kind === 'android';

const BackHome = () => (
  <Link href="/" className={cn(pill.secondary, 'no-underline')}>
    Back to home
  </Link>
);

const Row = ({
  item,
  saved,
  onToggle,
  onPlainClick,
  onFocus,
}: {
  item: QueueItem;
  saved: boolean;
  onToggle: () => void;
  onPlainClick: () => void;
  onFocus: () => void;
}) => {
  const meta = [item.podcastName, formatFileSize(item.sizeBytes)]
    .filter(Boolean)
    .join(' · ');
  return (
    <li
      onFocus={onFocus}
      className={cn(
        'flex gap-3 border-b border-line p-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-6',
        // A saved row is one line: title, then Undo.
        saved ? 'flex-row items-center bg-surface-subtle' : 'flex-col',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        {saved && (
          <Check
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-success"
          />
        )}
        <div className="min-w-0">
          <p
            className={cn(
              'm-0 text-[15px] font-semibold',
              saved ? 'text-ink-muted' : 'text-ink',
            )}
          >
            {item.title}
          </p>
          <p className="m-0 text-sm text-ink-muted">
            {saved ? 'Saved' : meta}
          </p>
        </div>
      </div>
      {/* The button keeps its place, so focus stays on it after Done/Undo. */}
      <div className="flex items-center gap-6">
        {!saved && (
          <SaveLink
            url={item.url}
            ariaLabel={`Episode file: ${item.title}`}
            className="flex-1 sm:flex-none"
            onPlainClick={onPlainClick}
          />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={
            saved ? `Undo: ${item.title} is not saved yet` : `Done: ${item.title} is saved`
          }
          className={cn(
            saved ? pill.text : pill.secondary,
            'min-h-12 shrink-0',
          )}
        >
          {saved ? 'Undo' : 'Done'}
        </button>
      </div>
    </li>
  );
};

const CopyLinks = ({ urls }: { urls: string[] }) => {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);
  const text = urls.join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };
  return (
    <details className="w-full rounded-ds-lg border border-line bg-surface p-4 sm:p-5">
      <summary className="cursor-pointer text-[15px] font-semibold text-ink">
        Have a lot of episodes?
      </summary>
      <div className="mt-3 flex flex-col items-start gap-3 text-sm leading-normal text-ink-muted">
        <p className="m-0">
          A download manager, such as JDownloader or Free Download Manager, can
          fetch them all in one go: the hosts only block other websites, not
          programs on your computer. Copy the links and paste them into it.
        </p>
        <button type="button" className={pill.secondary} onClick={() => void copy()}>
          Copy {urls.length === 1 ? 'the link' : `all ${urls.length} links`}
        </button>
        <p role="status" className={cn('m-0', !result && 'sr-only')}>
          {result === 'copied'
            ? `Copied ${urls.length === 1 ? '1 link' : `${urls.length} links`}, one per line.`
            : result === 'failed'
              ? 'Your browser blocked copying. Select the links below and copy them instead.'
              : ''}
        </p>
        {result === 'failed' && (
          <textarea
            readOnly
            aria-label="Episode links, one per line"
            value={text}
            rows={Math.min(urls.length, 6)}
            className="w-full rounded-ds-md border border-line bg-surface-subtle p-2 font-mono text-xs text-ink"
            onFocus={(event) => event.currentTarget.select()}
          />
        )}
        <p className="m-0">
          Or add the{' '}
          <a
            href={DOWNTHEMALL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-strong underline underline-offset-2"
          >
            DownThemAll
          </a>{' '}
          extension to Firefox or Chrome: it can save every episode link on this
          page at once.
        </p>
      </div>
    </details>
  );
};

/**
 * /open-audio?list=needs: every episode in Downloads that the publisher won't
 * let us fetch, on one page. Reads the stored queue and follows changes from
 * the tab that is downloading.
 */
export const SaveList = ({ inMemory = false }: { inMemory?: boolean }) => {
  const router = useRouter();
  const kind = useBrowserKind();
  const headingId = useId();
  const [storedItems, setStoredItems] = useState<QueueItem[] | null>(null);
  const queueItems = useDownloadQueue((state) => inMemory ? state.items : null);
  const items = useMemo(() => queueItems?.filter(isOnSaveList) ?? storedItems, [queueItems, storedItems]);
  const back = inMemory ? (
    <button type="button" className={pill.secondary} onClick={() => router.back()}>
      Back to Downloads
    </button>
  ) : <BackHome />;
  // Done/Undo pressed but not yet in storage (the latest press wins).
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState(false);
  // Presses the answering tab hasn't confirmed yet (it may be asleep).
  const [waiting, setWaiting] = useState<string[]>([]);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const [nudge, setNudge] = useState(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  // The row whose button last had focus, to recover focus if it goes away.
  const focusedKey = useRef<string | null>(null);

  useEffect(() => {
    if (inMemory) return;
    const load = () => setStoredItems(readStoredItems().filter(isOnSaveList));
    load();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === QUEUE_STORAGE_KEY) load();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [inMemory]);

  // Once storage agrees with a press (or the item is gone), stop overriding.
  useEffect(() => {
    if (!items) return;
    setPending((current) => {
      const next = { ...current };
      let changed = false;
      for (const [key, saved] of Object.entries(current)) {
        const item = items.find((i) => i.key === key);
        if (!item || isSavedByHand(item) === saved) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : current;
    });
    // Another tab removed the row that had focus: don't drop it on <body>.
    const key = focusedKey.current;
    if (
      key &&
      !items.some((item) => item.key === key) &&
      document.activeElement === document.body
    ) {
      focusedKey.current = null;
      headingRef.current?.focus();
    }
  }, [items]);

  // Storage caught up with a waiting press: stop retrying it.
  useEffect(() => {
    setWaiting((keys) => {
      const left = keys.filter((key) => key in pending);
      return left.length === keys.length ? keys : left;
    });
  }, [pending]);

  // Retry waiting presses: the answering tab may have woken up, or closed
  // (then this page records them itself).
  const recordRef = useRef<(item: QueueItem, saved: boolean) => Promise<void>>(
    async () => {},
  );
  useEffect(() => {
    if (waiting.length === 0 || !items) return;
    const retry = () => {
      for (const key of waiting) {
        const item = items.find((i) => i.key === key);
        const saved = pendingRef.current[key];
        if (item && saved !== undefined) void recordRef.current(item, saved);
      }
    };
    const timer = window.setInterval(retry, 5000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') retry();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [waiting, items]);

  useEffect(() => {
    if (!nudge) return;
    const timer = window.setTimeout(() => setNudge(false), 2500);
    return () => window.clearTimeout(timer);
  }, [nudge]);

  if (items === null) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center px-6 py-12">
        <p role="status" className="m-0 text-sm text-ink-muted">
          Loading your list…
        </p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-3 px-6 py-12 text-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-[22px] font-bold tracking-[-0.02em] outline-none"
        >
          Nothing left to save here
        </h1>
        <p className="m-0 max-w-[440px] text-[15px] leading-normal text-ink-muted">
          This list comes from Downloads in this browser. When a publisher
          blocks an episode, open Downloads and press Open all to see it here.
        </p>
        {back}
      </main>
    );
  }

  const isSaved = (item: QueueItem) => pending[item.key] ?? isSavedByHand(item);
  const savedCount = items.filter(isSaved).length;
  const allSaved = savedCount === items.length;
  const unsaved = items.filter((item) => !isSaved(item));

  /** Sends one press; 'waiting' presses are retried below. */
  const record = async (item: QueueItem, saved: boolean) => {
    const result = await requestSavedByHand(item.key, saved);
    // Pressed again meanwhile: the newer press is the one that counts.
    if (pendingRef.current[item.key] !== saved) return;
    if (result === 'waiting') {
      setWaiting((keys) => (keys.includes(item.key) ? keys : [...keys, item.key]));
      return;
    }
    setWaiting((keys) => keys.filter((key) => key !== item.key));
    if (result === 'failed') {
      setPending(({ [item.key]: _dropped, ...rest }) => rest);
      setFailed(true);
      return;
    }
    // No Downloads tab: this page recorded it, so note the download too.
    if (result === 'stored' && saved) {
      void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
    }
    setStoredItems(readStoredItems().filter(isOnSaveList));
  };

  recordRef.current = record;

  const toggle = (item: QueueItem) => {
    const saved = !isSaved(item);
    setFailed(false);
    if (inMemory) {
      if (!useDownloadQueue.getState().setSavedByHand(item.key, saved)) {
        setFailed(true);
      } else if (saved) {
        void markEpisodeDownloaded(item.podcastId, item.episodeId, item.title);
      }
      return;
    }
    pendingRef.current = { ...pendingRef.current, [item.key]: saved };
    setPending((current) => ({ ...current, [item.key]: saved }));
    void record(item, saved);
  };

  const groups = new Map<string, QueueItem[]>();
  for (const item of items) {
    groups.set(item.podcastName, [...(groups.get(item.podcastName) ?? []), item]);
  }
  const grouped = groups.size > 1;

  const renderList = (list: QueueItem[]) => (
    <ul className="m-0 flex w-full list-none flex-col rounded-ds-lg border border-line bg-surface p-0">
      {list.map((item) => (
        <Row
          key={item.key}
          item={item}
          saved={isSaved(item)}
          onToggle={() => void toggle(item)}
          onPlainClick={() => setNudge(true)}
          onFocus={() => {
            focusedKey.current = item.key;
          }}
        />
      ))}
    </ul>
  );

  return (
    <main
      aria-labelledby={headingId}
      className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-start gap-4 px-4 pb-20 pt-10 text-left sm:px-6"
    >
      <h1
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="m-0 text-[26px] font-bold leading-tight tracking-[-0.02em] outline-none sm:text-[28px]"
      >
        {allSaved
          ? 'All saved'
          : `Save ${items.length === 1 ? '1 episode' : `${items.length} episodes`} from your browser`}
      </h1>
      <p className="m-0 max-w-[640px] text-[15px] leading-normal text-ink-muted">
        {allSaved
          ? inMemory
            ? 'Every episode on this list is marked saved.'
            : 'Every episode on this list is marked saved. You can close this tab.'
          : "These hosts don't let other websites fetch their files, so save each one with your browser's link menu, then press Done."}
      </p>
      {!allSaved && (
        <SaveSteps
          kind={kind}
          highlight={nudge}
          insecure={unsaved.some((item) => item.url.startsWith('http:'))}
        />
      )}
      <p
        role="status"
        className={cn(
          'm-0 text-sm font-medium',
          failed ? 'text-danger' : nudge ? 'text-brand-strong' : 'text-ink-muted',
        )}
      >
        {failed
          ? "Couldn't record that in this browser. Try again."
          : waiting.length > 0 && !nudge
            ? `${savedCount} of ${items.length} done · waiting for your Downloads tab to record ${waiting.length === 1 ? 'one' : waiting.length}`
            : nudge
          ? isTouch(kind)
            ? 'Touch and hold the button instead, as above.'
            : 'Right-click the button instead, as above.'
          : `${savedCount} of ${items.length} done`}
      </p>
      {grouped
        ? Array.from(groups, ([podcastName, list]) => (
            <section key={podcastName} className="flex w-full flex-col gap-2">
              <h2 className="m-0 text-[17px] font-semibold text-ink">{podcastName}</h2>
              {renderList(list)}
            </section>
          ))
        : renderList(items)}
      <CopyLinks urls={(allSaved ? items : unsaved).map((item) => item.url)} />
      <p className="m-0 text-sm text-ink-muted">
        The{' '}
        <Link href="/download" className="text-brand-strong underline underline-offset-2">
          desktop app
        </Link>{' '}
        saves episodes like these directly, without these steps.
      </p>
      {back}
    </main>
  );
};
