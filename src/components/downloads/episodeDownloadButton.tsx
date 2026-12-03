'use client';
import type { ReactNode } from 'react';
import { ArrowDownToLine as Download, Check, Clock, ExternalLink, RotateCcw } from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/loadingSpinner';
import { cn } from '@/lib/utils';
import { useQueueItem } from '@/lib/downloadQueue/hooks';
import { openInNewTab } from '@/lib/downloadQueue/runner';
import { saveReadyFile } from '@/lib/downloadQueue/readyFiles';
import { useDownloadQueue, type QueueInput } from '@/lib/downloadQueue/store';

type Props = {
  input: QueueInput;
  alreadyDownloaded: boolean;
  testId?: string;
};

// Quiet pill on wide screens; a 44px round icon button on phones.
const base =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-default sm:h-10 sm:w-auto sm:px-3.5';
const quiet = 'bg-surface-muted text-ink hover:bg-line';

/** Text that's visible from `sm` up and read out (and testable) everywhere. */
const Label = ({ children }: { children: ReactNode }) => (
  <span className="sr-only sm:not-sr-only">{children}</span>
);

/**
 * The per-episode Download button. Every download goes through the app-wide
 * Downloads queue, so the button just reflects that episode's queue state.
 */
export const EpisodeDownloadButton = ({
  input,
  alreadyDownloaded,
  testId,
}: Props) => {
  const item = useQueueItem(input.podcastId, input.episodeId);
  const enqueue = () => useDownloadQueue.getState().enqueue([input]);

  switch (item?.status) {
    case 'queued':
      return (
        <button
          type="button"
          className={cn(base, quiet, 'text-ink-muted')}
          disabled
          data-testid={testId}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <Label>Waiting</Label>
        </button>
      );
    case 'downloading':
      return (
        <button
          type="button"
          className={cn(base, quiet, 'font-mono text-brand-strong')}
          disabled
          aria-label={`Downloading ${input.title}`}
          data-testid={testId}
        >
          <LoadingSpinner size={16} />
          <Label>
            {item.progress === null
              ? 'Downloading'
              : `${Math.round(item.progress * 100)}%`}
          </Label>
        </button>
      );
    case 'ready':
      // iPhone: the file is fetched and needs a tap to open the share sheet.
      return (
        <button
          type="button"
          className={cn(
            base,
            'w-auto bg-brand px-4 font-semibold text-on-brand hover:bg-brand-strong',
          )}
          onClick={() => void saveReadyFile(item)}
          aria-label={`Save ${input.title}`}
          data-testid={testId}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Save
        </button>
      );
    case 'needsOpen':
      return (
        <button
          type="button"
          className={cn(
            base,
            'bg-brand-tint font-semibold text-brand-strong hover:bg-brand-soft',
          )}
          onClick={() => openInNewTab(item)}
          aria-label={`Open ${input.title} in a new tab`}
          data-testid={testId}
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <Label>Open in new tab</Label>
        </button>
      );
    case 'failed':
      return (
        <button
          type="button"
          className={cn(
            base,
            'bg-danger-tint font-semibold text-danger hover:opacity-90',
          )}
          onClick={() => useDownloadQueue.getState().retry(item.key)}
          aria-label={`Retry ${input.title}`}
          data-testid={testId}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <Label>Retry</Label>
        </button>
      );
    default:
      if (item?.status === 'done' || alreadyDownloaded) {
        return (
          <button
            type="button"
            className={cn(base, 'bg-transparent text-success hover:bg-success-tint')}
            onClick={enqueue}
            aria-label={`Downloaded. Download ${input.title} again`}
            data-testid={testId}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <Label>Downloaded</Label>
          </button>
        );
      }
      return (
        <button
          type="button"
          className={cn(base, quiet)}
          onClick={enqueue}
          aria-label={`Download ${input.title}`}
          data-testid={testId}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <Label>Download</Label>
        </button>
      );
  }
};
