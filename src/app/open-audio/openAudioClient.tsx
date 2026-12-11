'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';
import { SaveLink, SaveSteps, useBrowserKind } from './saveSteps';
import { SaveList } from './saveList';

const BackHome = () => (
  <Link
    href="/"
    className="inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-[18px] text-[15px] font-medium text-ink no-underline hover:bg-surface-subtle"
  >
    Back to home
  </Link>
);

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

const BLOCKED_NOTE =
  "This podcast's host doesn't let other websites download its files, so save it from your browser's link menu instead.";

export const OpenAudioClient = () => {
  const searchParams = useSearchParams();
  const showList = searchParams.get('list') === 'needs';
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

  if (showList) return <SaveList inMemory={searchParams.get('queue') === 'live'} />;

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
