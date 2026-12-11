'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { EpisodeListItem } from '@/components/episodeList/episode';
import { formatFileSize } from '@/lib/episodeMeta';

const TERMS_KEY = 'bulk-terms-accepted-v1';

export const hasAcceptedBulkTerms = () => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(TERMS_KEY) === '1';
  } catch {
    return false;
  }
};

export const acceptBulkTerms = () => {
  try {
    localStorage.setItem(TERMS_KEY, '1');
  } catch {
    // Storage blocked: they'll simply be asked again next time.
  }
};

type Props = {
  items: EpisodeListItem[];
  /** Most episodes one selection can hold. */
  max: number;
  needsTerms: boolean;
  onClear: () => void;
  onDownload: () => void;
};

/** Total of the publisher-declared sizes, or null if most are unknown. */
const estimateSize = (items: EpisodeListItem[]) => {
  const known = items.filter(({ episode }) => episode.sizeBytes);
  if (known.length === 0 || known.length < items.length / 2) return null;
  const average =
    known.reduce((sum, { episode }) => sum + (episode.sizeBytes ?? 0), 0) /
    known.length;
  return formatFileSize(average * items.length);
};

/**
 * Floating bar shown while episodes are selected. Downloading two or more for
 * the first time needs the personal-use agreement ticked.
 */
export const SelectionBar = ({ items, max, needsTerms, onClear, onDownload }: Props) => {
  const [agreed, setAgreed] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const termsId = useId();
  const count = items.length;
  const askTerms = needsTerms && count >= 2;
  const size = estimateSize(items);

  // Let the Downloads dock sit above this bar.
  useEffect(() => {
    const root = document.documentElement;
    const bar = barRef.current;
    if (!bar) {
      root.style.setProperty('--selection-bar-height', '0px');
      return;
    }
    const update = () => {
      root.style.setProperty(
        '--selection-bar-height',
        `${bar.getBoundingClientRect().height + 12}px`,
      );
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => {
        window.removeEventListener('resize', update);
        root.style.setProperty('--selection-bar-height', '0px');
      };
    }
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.setProperty('--selection-bar-height', '0px');
    };
  }, [count > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  if (count === 0) return null;

  const downloadLabel = `Download ${count === 1 ? 'episode' : `${count} episodes`}`;

  return (
    <div
      className="fixed inset-x-0 z-30 flex justify-center px-3 sm:px-6"
      style={{
        bottom:
          'calc(0.75rem + var(--mini-player-height, 0px) + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div
        ref={barRef}
        role="region"
        aria-label="Selected episodes"
        className="flex w-full max-w-page flex-wrap items-center gap-x-3.5 gap-y-2 rounded-[18px] bg-inverse py-2 pl-4 pr-2 text-on-inverse shadow-float sm:py-3 sm:pl-[22px] sm:pr-3"
      >
        <div className="flex min-w-0 flex-1 flex-col sm:flex-none sm:flex-row sm:items-baseline sm:gap-3.5">
          <p className="m-0 text-[15px] font-semibold sm:text-base" aria-live="polite">
            {count} {count === 1 ? 'episode' : 'episodes'} selected
          </p>
          {count >= max ? (
            <span className="text-xs text-ink-on-dark-muted sm:text-sm">
              <span className="sm:hidden">That&apos;s the limit</span>
              <span className="hidden sm:inline">
                {max} is the most at once. Download these, then select more.
              </span>
            </span>
          ) : (
            size && (
              <span className="text-xs text-ink-on-dark-muted sm:text-sm">
                ≈ {size}
              </span>
            )
          )}
        </div>
        {askTerms && (
          <label
            htmlFor={termsId}
            className="order-last flex w-full cursor-pointer items-center gap-2.5 rounded-ds-md border border-white/20 px-3 py-2 text-sm text-on-inverse sm:order-none sm:w-auto sm:max-w-md"
          >
            <input
              id={termsId}
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="h-[18px] w-[18px] shrink-0 cursor-pointer accent-brand"
            />
            <span>
              These are for my personal listening, and I&apos;ll respect the
              publisher&apos;s terms.
            </span>
          </label>
        )}
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full px-2.5 text-sm text-ink-on-dark-muted transition-colors hover:text-on-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-inverse sm:px-3.5 sm:text-[15px]"
            onClick={() => {
              setAgreed(false);
              onClear();
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-on-inverse px-4 text-[15px] font-semibold text-inverse transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
            disabled={askTerms && !agreed}
            aria-label={downloadLabel}
            onClick={() => {
              setAgreed(false);
              onDownload();
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download
            <span className="hidden sm:inline">
              {count === 1 ? ' episode' : ` ${count} episodes`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
