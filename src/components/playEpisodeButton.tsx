'use client';
import { Pause, Play } from 'lucide-react';
import { Button } from './ui/button';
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
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        'h-11 w-11 shrink-0 rounded-full border border-border/70',
        isCurrent && 'border-primary text-primary',
        className,
      )}
      aria-label={isPlaying ? `Pause ${track.title}` : `Play preview of ${track.title}`}
      aria-pressed={isPlaying}
      onClick={() => (isCurrent ? toggle() : play(track))}
    >
      {isPlaying ? (
        <Pause className="h-4 w-4 fill-current" />
      ) : (
        <Play className="h-4 w-4 fill-current" />
      )}
    </Button>
  );
};
