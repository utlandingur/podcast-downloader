'use client';
import { Pause, Play } from 'lucide-react';
import { isSameTrack, usePlayer, type PlayerTrack } from '@/lib/player/store';
import { cn } from '@/lib/utils';

type Props = {
  track: PlayerTrack;
  className?: string;
};

export const PlayEpisodeButton = ({ track, className }: Props) => {
  const isCurrent = usePlayer((state) => isSameTrack(state.track, track));
  const playing = usePlayer((state) => state.playing);
  const play = usePlayer((state) => state.play);
  const toggle = usePlayer((state) => state.toggle);

  const isPlaying = isCurrent && playing;

  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        isCurrent && 'border-brand text-brand',
        className,
      )}
      aria-label={isPlaying ? `Pause ${track.title}` : `Play preview of ${track.title}`}
      aria-pressed={isPlaying}
      onClick={() => (isCurrent ? toggle() : play(track))}
    >
      {isPlaying ? (
        <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ) : (
        <Play className="ml-0.5 h-3 w-3 fill-current" aria-hidden="true" />
      )}
    </button>
  );
};
