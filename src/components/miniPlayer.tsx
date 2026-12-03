'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { Button } from './ui/button';
import { usePlayer } from '@/lib/player/store';
import { useDownloadQueue } from '@/lib/downloadQueue/store';
import { formatDuration } from '@/lib/episodeMeta';
import { getOpenAudioUrl } from '@/lib/openAudio';
import { cn } from '@/lib/utils';

const SPEEDS = [1, 1.25, 1.5, 2];
const HEIGHT_VAR = '--mini-player-height';

const formatTime = (seconds: number) => formatDuration(seconds) ?? '0:00';

const seekAudio = (audio: HTMLAudioElement | null, delta: number) => {
  if (!audio) return;
  const max = Number.isFinite(audio.duration) ? audio.duration : Infinity;
  audio.currentTime = Math.min(Math.max(0, audio.currentTime + delta), max);
};

const setHeightVar = (px: number) => {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty(HEIGHT_VAR, `${Math.round(px)}px`);
};

export const MiniPlayer = () => {
  const track = usePlayer((state) => state.track);
  const playing = usePlayer((state) => state.playing);
  const toggleRequest = usePlayer((state) => state.toggleRequest);
  const setPlaying = usePlayer((state) => state.setPlaying);
  const close = usePlayer((state) => state.close);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [queued, setQueued] = useState(false);

  // New track: reset state; autoplay is attempted by the audio element itself.
  useEffect(() => {
    setPosition(0);
    setDuration(0);
    setFailed(false);
    setQueued(false);
  }, [track?.podcastId, track?.episodeId]);

  // Play / pause requests from PlayEpisodeButton or the Media Session.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || toggleRequest === 0) return;
    if (audio.paused) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, [toggleRequest, setPlaying]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[speedIndex];
  }, [speedIndex, track]);

  // Publish the bar height so the Downloads dock can sit above it.
  useEffect(() => {
    const bar = barRef.current;
    if (!track || !bar) {
      setHeightVar(0);
      return;
    }
    setHeightVar(bar.getBoundingClientRect().height);
    if (typeof ResizeObserver === 'undefined') return () => setHeightVar(0);
    const observer = new ResizeObserver(([entry]) => {
      setHeightVar(entry.target.getBoundingClientRect().height);
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      setHeightVar(0);
    };
  }, [track]);

  const seekBy = (delta: number) => seekAudio(audioRef.current, delta);

  // Lock screen / headphone controls where the browser supports them.
  useEffect(() => {
    if (!track || typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.podcastName,
      artwork: track.image
        ? [{ src: track.image, sizes: '512x512' }]
        : undefined,
    });
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void audioRef.current?.play()],
      ['pause', () => audioRef.current?.pause()],
      [
        'seekbackward',
        (details) => seekAudio(audioRef.current, -(details.seekOffset ?? 15)),
      ],
      [
        'seekforward',
        (details) => seekAudio(audioRef.current, details.seekOffset ?? 30),
      ],
      [
        'seekto',
        (details) => {
          if (audioRef.current && details.seekTime != null) {
            audioRef.current.currentTime = details.seekTime;
          }
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Action not supported by this browser.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          // ignore
        }
      }
      session.metadata = null;
    };
  }, [track]);

  if (!track) return null;

  const handleDownload = () => {
    const queue = useDownloadQueue.getState();
    queue.enqueue([
      {
        podcastId: track.podcastId,
        podcastName: track.podcastName,
        episodeId: track.episodeId,
        title: track.title,
        url: track.url,
        filename: track.filename,
      },
    ]);
    queue.setExpanded(false);
    setQueued(true);
  };

  const handleClose = () => {
    audioRef.current?.pause();
    close();
  };

  const speed = SPEEDS[speedIndex];
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;

  return (
    <div
      ref={barRef}
      role="region"
      aria-label="Episode player"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] text-left shadow-[0_-8px_24px_rgba(0,0,0,0.12)] backdrop-blur"
    >
      <audio
        ref={audioRef}
        key={`${track.podcastId}:${track.episodeId}`}
        src={track.url}
        autoPlay
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          event.currentTarget.playbackRate = SPEEDS[speedIndex];
        }}
        onDurationChange={(event) => setDuration(event.currentTarget.duration)}
        onError={() => {
          setFailed(true);
          setPlaying(false);
        }}
      />
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        {track.image && (
          <img
            src={track.image}
            alt=""
            width={40}
            height={40}
            className="hidden h-10 w-10 shrink-0 rounded-md object-cover sm:block"
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-sm font-semibold">{track.title}</span>
            <span className="hidden truncate text-xs text-muted-foreground md:inline">
              {track.podcastName}
            </span>
          </div>
          {failed ? (
            <p className="text-xs text-muted-foreground" role="status">
              Can&apos;t play this episode here.{' '}
              <a
                href={getOpenAudioUrl(track.url)}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Open file
              </a>
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <span className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">
                {formatTime(position)}
              </span>
              <input
                type="range"
                min={0}
                max={safeDuration || 1}
                step={1}
                value={Math.min(position, safeDuration || 1)}
                disabled={!safeDuration}
                onChange={(event) => {
                  const audio = audioRef.current;
                  const next = Number(event.target.value);
                  if (audio) audio.currentTime = next;
                  setPosition(next);
                }}
                aria-label="Seek"
                aria-valuetext={`${formatTime(position)} of ${formatTime(safeDuration)}`}
                className="h-11 min-w-0 flex-1 cursor-pointer accent-primary"
              />
              <span className="w-12 shrink-0 text-right font-mono text-[11px] text-muted-foreground">
                {safeDuration ? formatTime(safeDuration) : '--:--'}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-11 w-11 rounded-full sm:inline-flex"
            aria-label="Back 15 seconds"
            onClick={() => seekBy(-15)}
            disabled={failed}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            className="h-11 w-11 rounded-full"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => usePlayer.getState().toggle()}
            disabled={failed}
          >
            {playing ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-11 w-11 rounded-full sm:inline-flex"
            aria-label="Forward 30 seconds"
            onClick={() => seekBy(30)}
            disabled={failed}
          >
            <RotateCw className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="hidden h-11 min-w-14 rounded-full px-2 font-mono text-xs sm:inline-flex"
            aria-label={`Playback speed ${speed}×, change speed`}
            onClick={() => setSpeedIndex((index) => (index + 1) % SPEEDS.length)}
          >
            {speed}×
          </Button>
          <Button
            type="button"
            variant="secondary"
            className={cn('h-11 rounded-full px-3', queued && 'text-muted-foreground')}
            onClick={handleDownload}
            disabled={queued}
            aria-label={queued ? 'Added to Downloads' : `Download ${track.title}`}
          >
            <Download className="h-4 w-4" />
            <span className="hidden md:inline">{queued ? 'Added' : 'Download'}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-11 w-11 rounded-full"
            aria-label="Close player"
            onClick={handleClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
