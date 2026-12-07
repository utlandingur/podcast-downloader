'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AudioPlayerCard } from '@/components/audioPlayerCard';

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

export const OpenAudioClient = () => {
  const searchParams = useSearchParams();
  const batchKey = searchParams.get('batch');
  const batchState = useBatchItems(batchKey);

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
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">Manual downloads</h1>
        <p className="max-w-[640px] text-[15px] leading-normal text-ink-muted">
          Some downloads need a manual step. Use the player controls or open
          the file directly to download.

          Chrome on desktop has 3 dots menu in the audio player with a download
          option.
        </p>
        <div className="max-h-[70vh] w-full overflow-y-auto rounded-ds-lg border border-line p-3">
          {items.map((item, index) => (
            <AudioPlayerCard
              key={`${item.url}-${index}`}
              title={item.title}
              url={item.url}
              compact
            />
          ))}
        </div>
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
      <h1 className="text-[28px] font-bold tracking-[-0.02em]">Episode player</h1>
      <p className="max-w-[640px] text-[15px] leading-normal text-ink-muted">
        Some hosts block direct downloads. Use the three-dot menu in the player
        to download if needed.
      </p>
      <div className="w-full">
        <AudioPlayerCard title="Now playing" url={audioUrl} />
      </div>
      <BackHome />
    </main>
  );
};
