'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
 * the first time needs the personal-use agreement ticked, as the bulk download
 * dialog always required.
 */
export const SelectionBar = ({ items, needsTerms, onClear, onDownload }: Props) => {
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
    const observer = new ResizeObserver(() => {
      root.style.setProperty(
        '--selection-bar-height',
        `${bar.getBoundingClientRect().height + 12}px`,
      );
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.setProperty('--selection-bar-height', '0px');
    };
  }, [count > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  if (count === 0) return null;

  return (
    <div
      className="fixed inset-x-0 z-30 flex justify-center px-3"
      style={{
        bottom:
          'calc(1rem + var(--mini-player-height, 0px) + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div
        ref={barRef}
        role="region"
        aria-label="Selected episodes"
        className="flex w-full max-w-[720px] flex-col gap-3 rounded-2xl bg-foreground p-3 text-background shadow-2xl sm:flex-row sm:items-center sm:gap-4 sm:pl-5"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm font-semibold" aria-live="polite">
            {count} {count === 1 ? 'episode' : 'episodes'} selected
            {size && (
              <span className="font-normal opacity-75"> · ≈ {size}</span>
            )}
          </p>
          {askTerms && (
            <div className="flex items-start gap-2 text-xs">
              <Checkbox
                id={termsId}
                checked={agreed}
                onCheckedChange={(value) => setAgreed(value === true)}
                className="mt-0.5 border-background data-[state=checked]:bg-background data-[state=checked]:text-foreground"
              />
              <label htmlFor={termsId} className="opacity-90">
                These are for my personal listening, and I&apos;ll respect the
                podcast host&apos;s terms.
              </label>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="ghost"
            size="sm"
            className="h-11 text-background hover:bg-background/10 hover:text-background"
            onClick={() => {
              setAgreed(false);
              onClear();
            }}
          >
            <X className="h-4 w-4" />
            Clear
          </Button>
          <Button
            size="sm"
            className="h-11 rounded-full bg-background px-5 text-foreground hover:bg-background/90"
            disabled={askTerms && !agreed}
            onClick={() => {
              setAgreed(false);
              onDownload();
            }}
          >
            <Download className="h-4 w-4" />
            Download {count === 1 ? 'episode' : `${count} episodes`}
          </Button>
        </div>
      </div>
    </div>
  );
};
