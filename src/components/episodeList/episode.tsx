import type { PodcastEpisodeV2 } from '@/types/podcasts';
import { DownloadState } from '@/components/downloadPodcastButton';
import { EpisodeDownloadButton } from '@/components/downloads/episodeDownloadButton';
import { PlayEpisodeButton } from '@/components/playEpisodeButton';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import DOMPurify from 'dompurify';
import { CSSProperties } from 'react';
import { Skeleton } from '../ui/skeleton';
import { formatEpisodeFilename } from '@/lib/formatEpisodeFilename';
import { getEpisodeMetaParts } from '@/lib/episodeMeta';

export type EpisodeListItem = {
  episode: PodcastEpisodeV2;
  updateDownloadState: (id: number, state: DownloadState) => void;
};

type EpisodeProps = {
  episode: PodcastEpisodeV2;
  style: CSSProperties;
  podcastId: string;
  podcastName: string;
  podcastImage?: string;
  showBorder: boolean;
  selected: boolean;
  onToggleSelected: (id: number) => void;
};

export const Episode = ({
  episode,
  podcastId,
  podcastName,
  podcastImage,
  style,
  showBorder,
  selected,
  onToggleSelected,
}: EpisodeProps) => {
  const { id, title, description, episodeUrl, downloadState } = episode;
  const datePublished = new Date(episode.datePublished);

  const cleanDescription = DOMPurify.sanitize(description);
  const metaParts = [
    datePublished.toLocaleDateString(),
    ...getEpisodeMetaParts(episode),
  ];
  const filename = formatEpisodeFilename({
    podcastName,
    episodeNumber: episode.episodeNumber,
    episodeTitle: title,
  });
  const episodeId = id.toString();
  const checkboxId = `select-episode-${id}`;

  return (
    <div
      style={style}
      className={cn(
        'flex h-full gap-3 px-3 py-4 transition-colors hover:bg-muted/40 sm:px-4',
        showBorder && 'border-b border-border/40',
        selected && 'bg-primary/10 hover:bg-primary/15',
      )}
    >
      <div className="flex shrink-0 flex-col items-center gap-3 pt-0.5">
        <label
          htmlFor={checkboxId}
          className="flex h-11 w-11 cursor-pointer items-center justify-center"
        >
          <Checkbox
            id={checkboxId}
            checked={selected}
            onCheckedChange={() => onToggleSelected(id)}
            aria-label={`Select ${title}`}
            className="h-5 w-5"
          />
        </label>
        <PlayEpisodeButton
          track={{
            podcastId,
            podcastName,
            episodeId,
            title,
            url: episodeUrl,
            filename,
            image: podcastImage,
          }}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div
            className={cn(
              'font-mono text-xs tracking-wide text-muted-foreground',
            )}
          >
            {metaParts.join(' · ')}
          </div>
          <div
            className={cn('line-clamp-2 text-base font-semibold leading-snug')}
          >
            {title}
          </div>
          <div
            className={cn(
              'line-clamp-2 text-ellipsis text-sm text-muted-foreground',
            )}
            dangerouslySetInnerHTML={{ __html: cleanDescription }}
          />
        </div>
        <div className={cn('flex justify-end')}>
          <EpisodeDownloadButton
            input={{
              podcastId,
              podcastName,
              episodeId,
              title,
              url: episodeUrl,
              filename,
              sizeBytes: episode.sizeBytes,
            }}
            alreadyDownloaded={downloadState === DownloadState.Downloaded}
            testId={`download-${id}`}
          />
        </div>
      </div>
    </div>
  );
};

export const EpisodeSkeleton = () => (
  <div className="flex flex-col gap-3 px-4 py-4">
    <Skeleton className="h-3 w-24" />
    <Skeleton className="h-5 w-full" />
    <Skeleton className="h-4 w-5/6" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-9 w-36" />
  </div>
);
