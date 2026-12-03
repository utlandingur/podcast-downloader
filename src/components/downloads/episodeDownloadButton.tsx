'use client';
import { Check, Clock, Download, ExternalLink, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const base = 'h-10 rounded-full px-3 sm:px-4';

  switch (item?.status) {
    case 'queued':
      return (
        <Button
          size="sm"
          variant="secondary"
          className={base}
          disabled
          data-testid={testId}
        >
          <Clock className="h-4 w-4" />
          Waiting
        </Button>
      );
    case 'downloading':
      return (
        <Button
          size="sm"
          variant="secondary"
          className={base}
          disabled
          aria-label={`Downloading ${input.title}`}
          data-testid={testId}
        >
          <LoadingSpinner size={16} />
          {item.progress === null
            ? 'Downloading'
            : `${Math.round(item.progress * 100)}%`}
        </Button>
      );
    case 'ready':
      return (
        <Button
          size="sm"
          className={base}
          onClick={() => void saveReadyFile(item)}
          aria-label={`Save ${input.title}`}
          data-testid={testId}
        >
          <Download className="h-4 w-4" />
          Save
        </Button>
      );
    case 'needsOpen':
      return (
        <Button
          size="sm"
          variant="secondary"
          className={base}
          onClick={() => openInNewTab(item)}
          data-testid={testId}
        >
          <ExternalLink className="h-4 w-4" />
          Open in new tab
        </Button>
      );
    case 'failed':
      return (
        <Button
          size="sm"
          variant="outline"
          className={cn(base, 'border-destructive/40 text-destructive')}
          onClick={() => useDownloadQueue.getState().retry(item.key)}
          data-testid={testId}
        >
          <RotateCcw className="h-4 w-4" />
          Retry
        </Button>
      );
    default:
      if (item?.status === 'done' || alreadyDownloaded) {
        return (
          <Button
            size="sm"
            variant="outline"
            className={cn(base, 'text-muted-foreground')}
            onClick={enqueue}
            aria-label={`Downloaded. Download ${input.title} again`}
            data-testid={testId}
          >
            <Check className="h-4 w-4" />
            Downloaded
          </Button>
        );
      }
      return (
        <Button
          size="sm"
          variant="secondary"
          className={base}
          onClick={enqueue}
          aria-label={`Download ${input.title}`}
          data-testid={testId}
        >
          <Download className="h-4 w-4" />
          Download
        </Button>
      );
  }
};
