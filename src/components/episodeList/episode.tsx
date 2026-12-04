'use client';
import type { PodcastEpisodeV2 } from '@/types/podcasts';
import { DownloadState } from '@/components/downloadPodcastButton';
import { EpisodeDownloadButton } from '@/components/downloads/episodeDownloadButton';
import { PlayEpisodeButton } from '@/components/playEpisodeButton';
import { cn } from '@/lib/utils';
import type { CSSProperties, MouseEvent } from 'react';
import { Skeleton } from '../ui/skeleton';
import { formatEpisodeFilename } from '@/lib/formatEpisodeFilename';
import {
  formatDuration,
  formatFileSize,
  formatFileType,
} from '@/lib/episodeMeta';
import { isSameTrack, usePlayer } from '@/lib/player/store';
import { usePlayerProgress } from '@/components/podcast/playerProgress';
import { badge } from '@/components/podcast/styles';

export type EpisodeListItem = {
  episode: PodcastEpisodeV2;
};

/** How a checkbox was ticked: Shift extends the selection as a range. */
export type ToggleSelected = (id: number, options: { range: boolean }) => void;

type EpisodeProps = {
  episode: PodcastEpisodeV2;
  style?: CSSProperties;
  podcastId: string;
  podcastName: string;
  podcastImage?: string;
  showBorder: boolean;
  selected: boolean;
  isNew?: boolean;
  onToggleSelected: ToggleSelected;
};

const formatDate = (value: Date | string, withYear: boolean) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });
};

/** "#248 · 28 Nov 2026 · 42:18 · 39 MB · MP3"; the number and year from `sm` up. */
const EpisodeMeta = ({ episode }: { episode: PodcastEpisodeV2 }) => {
  const number = [
    episode.seasonNumber ? `S${episode.seasonNumber}` : null,
    episode.episodeNumber ? `#${episode.episodeNumber}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const rest = [
    formatDuration(episode.durationSeconds),
    formatFileSize(episode.sizeBytes),
    formatFileType(episode.fileType, episode.episodeUrl),
  ].filter(Boolean);
  const longDate = formatDate(episode.datePublished, true);
  const shortDate = formatDate(episode.datePublished, false);
  const tail = rest.length ? ` · ${rest.join(' · ')}` : '';
  return (
    <span className="font-mono text-xs text-ink-muted sm:text-[13px]">
      {number && <span className="hidden sm:inline">{number} · </span>}
      {longDate && <span className="hidden sm:inline">{longDate}</span>}
      {shortDate && <span className="sm:hidden">{shortDate}</span>}
      {tail}
    </span>
  );
};

/** "Now playing ━━━━ 3:12" under the playing episode (wide screens). */
const NowPlayingLine = () => {
  const playing = usePlayer((state) => state.playing);
  const position = usePlayerProgress((state) => state.position);
  const duration = usePlayerProgress((state) => state.duration);
  const percent =
    duration > 0 ? Math.min(100, Math.max(0, (position / duration) * 100)) : 0;
  return (
    <span className="mt-1 hidden items-center gap-2.5 font-mono text-xs text-brand-strong sm:flex">
      <span>{playing ? 'Now playing' : 'Paused'}</span>
      <span
        aria-hidden="true"
        className="h-1 max-w-[280px] flex-1 overflow-hidden rounded-full bg-brand-soft"
      >
        <span
          className="block h-1 rounded-full bg-brand"
          style={{ width: `${percent}%` }}
        />
      </span>
      <span>{formatDuration(position) ?? '0:00'}</span>
    </span>
  );
};

// Shift-click should pick a range, not highlight text between the clicks.
const preventShiftSelect = (event: MouseEvent<HTMLElement>) => {
  if (event.shiftKey) event.preventDefault();
};

export const Episode = ({
  episode,
  podcastId,
  podcastName,
  podcastImage,
  style,
  showBorder,
  selected,
  isNew = false,
  onToggleSelected,
}: EpisodeProps) => {
  const { id, title, episodeUrl, downloadState } = episode;
  const filename = formatEpisodeFilename({
    podcastName,
    episodeNumber: episode.episodeNumber,
    episodeTitle: title,
  });
  const episodeId = id.toString();
  const checkboxId = `select-episode-${id}`;
  const isCurrent = usePlayer((state) =>
    isSameTrack(state.track, { podcastId, episodeId }),
  );
  const isDownloaded = downloadState === DownloadState.Downloaded;

  return (
    <div
      style={style}
      className={cn(
        'flex items-center gap-2.5 overflow-hidden bg-surface px-4 py-3 transition-colors sm:gap-3.5 sm:py-3.5',
        showBorder && 'border-b border-line',
        selected && 'bg-brand-tint',
        isCurrent && !selected && 'bg-surface-subtle',
      )}
    >
      <label
        htmlFor={checkboxId}
        onMouseDown={preventShiftSelect}
        className="-mx-2.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center sm:-mx-3"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={selected}
          // Click (not change) carries Shift, also when the label was clicked
          // or Space was pressed.
          onChange={() => {}}
          onClick={(event) =>
            onToggleSelected(id, { range: event.shiftKey })
          }
          aria-label={`Select ${title}`}
          className="h-[22px] w-[22px] cursor-pointer accent-brand [color-scheme:light] sm:h-5 sm:w-5"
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
      <label
        htmlFor={checkboxId}
        onMouseDown={preventShiftSelect}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-[3px] sm:gap-1"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[15px] font-semibold leading-snug text-ink">
            {title}
          </span>
          {isNew && !isDownloaded && (
            <span className={cn(badge.new, 'hidden sm:inline-flex')}>NEW</span>
          )}
          {isDownloaded && (
            <span className={cn(badge.downloaded, 'hidden sm:inline-flex')}>
              DOWNLOADED
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          {isNew && !isDownloaded && (
            <span className={cn(badge.new, 'px-[7px] text-[10px] sm:hidden')}>
              NEW
            </span>
          )}
          {isDownloaded && (
            <span
              className={cn(badge.downloaded, 'px-[7px] text-[10px] sm:hidden')}
            >
              DOWNLOADED
            </span>
          )}
          <EpisodeMeta episode={episode} />
        </span>
        {isCurrent && <NowPlayingLine />}
      </label>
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
        alreadyDownloaded={isDownloaded}
        testId={`download-${id}`}
      />
    </div>
  );
};

export const EpisodeSkeleton = () => (
  <div className="flex items-center gap-3.5 border-b border-line px-4 py-3.5 last:border-b-0">
    <Skeleton className="h-5 w-5 rounded" />
    <Skeleton className="h-11 w-11 rounded-full" />
    <div className="flex flex-1 flex-col gap-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <Skeleton className="h-10 w-11 rounded-full sm:w-28" />
  </div>
);
