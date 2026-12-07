'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';
import { SaveLink, SaveSteps, useBrowserKind } from './saveSteps';

type BatchItem = {
  title: string;
  url: string;
};

type BatchPayload = {
  createdAt?: number;
  items?: BatchItem[];
};

const BackHome = () => (
  <Link
    href="/"
    className="inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-[18px] text-[15px] font-medium text-ink no-underline hover:bg-surface-subtle"
  >
    Back to home
  </Link>
);

const BATCH_TTL_MS = 24 * 60 * 60 * 1000;

const getAudioUrl = (rawUrl: string | null) => {
  if (!rawUrl) return null;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
};

const useBatchItems = (batchKey: string | null) => {
  const [state, setState] = useState<{
    status: 'loading' | 'ready' | 'missing' | 'expired';
    items: BatchItem[];
  }>({ status: 'loading', items: [] });

  useEffect(() => {
    if (!batchKey) return;
    const raw = localStorage.getItem(batchKey);
    if (!raw) {
      setState({ status: 'missing', items: [] });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as BatchPayload | BatchItem[];
      const payload = Array.isArray(parsed)
        ? { createdAt: Date.now(), items: parsed }
        : parsed;
      const createdAt = payload.createdAt ?? Date.now();
      if (Date.now() - createdAt > BATCH_TTL_MS) {
        localStorage.removeItem(batchKey);
        setState({ status: 'expired', items: [] });
        return;
      }
      const sanitized = (payload.items ?? [])
        .map((item) => ({
          title: item.title,
          url: getAudioUrl(item.url) || '',
        }))
        .filter((item) => item.url);
      setState({
        status: sanitized.length ? 'ready' : 'missing',
        items: sanitized,
      });
    } catch {
      setState({ status: 'missing', items: [] });
    }
  }, [batchKey]);

  return state;
};

const BLOCKED_NOTE =
  "This podcast's host doesn't let other websites download its files, so save it from your browser's link menu instead.";

export const OpenAudioClient = () => {
  const searchParams = useSearchParams();
  const batchKey = searchParams.get('batch');
  const batchState = useBatchItems(batchKey);
  const kind = useBrowserKind();
  // A plain click on the file only plays it: point at the steps instead.
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (!nudge) return;
    const timer = window.setTimeout(() => setNudge(false), 2500);
    return () => window.clearTimeout(timer);
  }, [nudge]);
  const title = searchParams.get('title')?.slice(0, 300) || null;

  const audioUrl = useMemo(
    () => getAudioUrl(searchParams.get('url')),
    [searchParams],
  );

  if (batchKey) {
    if (batchState.status === 'loading') {
      return (
        <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <div role="status" className="text-sm text-ink-muted">Loading list...</div>
        </main>
      );
    }

    if (batchState.status === 'expired') {
      return (
        <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Download list expired</h1>
          <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
            This list is more than a day old. Go back to the show, select the
            episodes again and press Download.
          </p>
          <BackHome />
        </main>
      );
    }

    if (batchState.status === 'missing') {
      return (
        <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">No downloads found</h1>
          <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
            We could not find the download list for this session.
          </p>
          <BackHome />
        </main>
      );
    }

    const { items } = batchState;

    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-start gap-4 px-6 pb-20 pt-10 text-left">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">Save these episodes</h1>
        <p className="m-0 max-w-[640px] text-[15px] leading-normal text-ink-muted">
          {BLOCKED_NOTE}
        </p>
        <SaveSteps
          kind={kind}
          highlight={nudge}
          insecure={items.some((item) => item.url.startsWith('http:'))}
        />
        <ul className="m-0 flex w-full list-none flex-col rounded-ds-lg border border-line p-0">
          {items.map((item, index) => (
            <li
              key={`${item.url}-${index}`}
              className="flex flex-col gap-3 border-b border-line p-4 last:border-b-0"
            >
              <p className="m-0 text-sm font-semibold text-ink">{item.title}</p>
              <SaveLink
                url={item.url}
                className="self-start"
                onPlainClick={() => setNudge(true)}
              />
            </li>
          ))}
        </ul>
        <BackHome />
      </main>
    );
  }

  if (!audioUrl) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-3 px-6 py-12 text-center">
        <h1 className="text-[22px] font-bold tracking-[-0.02em]">Invalid audio link</h1>
        <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
          We could not open that episode. Please go back and try again.
        </p>
        <BackHome />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-start gap-4 px-6 pb-20 pt-10 text-left">
      <h1 className="m-0 text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[28px]">
        {title ?? 'Save this episode'}
      </h1>
      <p className="m-0 max-w-[640px] text-[15px] leading-normal text-ink-muted">
        {BLOCKED_NOTE}
      </p>
      <SaveLink
        url={audioUrl}
        className="w-full sm:w-auto"
        onPlainClick={() => setNudge(true)}
      />
      <p
        role="status"
        className={cn('m-0 -mt-2 text-sm text-brand-strong', !nudge && 'sr-only')}
      >
        {nudge
          ? kind === 'ios' || kind === 'ios-other' || kind === 'android'
            ? 'Touch and hold the button instead, as below.'
            : 'Right-click the button instead, as below.'
          : ''}
      </p>
      <SaveSteps
        kind={kind}
        highlight={nudge}
        insecure={audioUrl.startsWith('http:')}
      />
      <div className="flex w-full flex-col gap-2">
        <p className="m-0 text-sm font-semibold text-ink-muted">Or listen here</p>
        <audio className="w-full" controls preload="none" src={audioUrl} />
      </div>
      <p className="m-0 text-sm text-ink-muted">
        The{' '}
        <Link href="/download" className="text-brand-strong underline underline-offset-2">
          desktop app
        </Link>{' '}
        saves episodes like this one directly.
      </p>
      <BackHome />
    </main>
  );
};
