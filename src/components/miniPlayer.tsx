'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, X } from 'lucide-react';
import { usePlayerProgress } from '@/components/podcast/playerProgress';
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
    usePlayerProgress.setState({ position: 0, duration: 0 });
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

  // Let the playing episode row show the same progress.
  useEffect(() => {
    usePlayerProgress.setState({
      duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
    });
  }, [duration]);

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
  const durationLabel = safeDuration ? formatTime(safeDuration) : '--:--';
  const roundButton =
    'inline-flex shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50';
  const mutedButton = cn(
    roundButton,
    'h-11 w-11 bg-surface-muted text-xs font-semibold text-ink hover:bg-line',
  );

  return (
    <div
      ref={barRef}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:px-0 sm:pb-0"
    >
      <div
        role="region"
        aria-label="Episode player"
        className="pointer-events-auto rounded-[18px] border border-line bg-surface p-2 text-left text-ink shadow-[0_12px_30px_-16px_rgba(15,23,42,0.45)] sm:rounded-none sm:border-x-0 sm:border-b-0 sm:p-0 sm:pb-[env(safe-area-inset-bottom)] sm:shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.3)]"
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
          onTimeUpdate={(event) => {
            const time = event.currentTarget.currentTime;
            setPosition(time);
            usePlayerProgress.setState({ position: time });
          }}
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
        <div className="mx-auto flex max-w-page items-center gap-2.5 sm:gap-3.5 sm:px-6 sm:py-3">
          {track.image && (
            <img
              src={track.image}
              alt=""
              width={48}
              height={48}
              className="h-10 w-10 shrink-0 rounded-ds-sm object-cover sm:h-12 sm:w-12"
            />
          )}

          <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
            <span className="truncate text-sm font-semibold">{track.title}</span>
            {failed ? (
              <p className="m-0 text-xs text-ink-muted" role="status">
                Can&apos;t play this episode here.{' '}
                <a
                  href={getOpenAudioUrl(track.url, track.title)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-brand-strong underline underline-offset-4"
                >
                  Open file
                </a>
              </p>
            ) : (
              <>
                <span className="truncate font-mono text-xs text-ink-muted sm:hidden">
                  {formatTime(position)} / {durationLabel} · {speed}×
                </span>
                <span className="hidden truncate text-xs text-ink-muted sm:block">
                  {playing
                    ? `${track.podcastName} · streams from the publisher, nothing is saved`
                    : `${track.podcastName} · Paused`}
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              className={cn(mutedButton, 'hidden sm:inline-flex')}
              aria-label="Back 15 seconds"
              onClick={() => seekBy(-15)}
              disabled={failed}
            >
              −15
            </button>
            <button
              type="button"
              className={cn(
                roundButton,
                'h-11 w-11 bg-brand text-on-brand hover:bg-brand-strong sm:h-12 sm:w-12',
              )}
              aria-label={playing ? 'Pause' : 'Play'}
              onClick={() => usePlayer.getState().toggle()}
              disabled={failed}
            >
              {playing ? (
                <Pause className="h-[18px] w-[18px] fill-current" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-[18px] w-[18px] fill-current" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className={cn(mutedButton, 'hidden sm:inline-flex')}
              aria-label="Forward 30 seconds"
              onClick={() => seekBy(30)}
              disabled={failed}
            >
              +30
            </button>
          </div>

          {!failed && (
            <div className="hidden min-w-0 flex-[2_1_240px] items-center gap-2.5 font-mono text-xs text-ink-muted md:flex">
              <span className="shrink-0">{formatTime(position)}</span>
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
                className="h-11 min-w-0 flex-1 cursor-pointer accent-brand"
              />
              <span className="shrink-0">{durationLabel}</span>
            </div>
          )}

          <button
            type="button"
            className="hidden h-11 min-w-[60px] shrink-0 items-center justify-center rounded-full bg-surface-muted px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex"
            aria-label={`Playback speed ${speed}×, change speed`}
            onClick={() => setSpeedIndex((index) => (index + 1) % SPEEDS.length)}
          >
            {speed}×
          </button>
          <button
            type="button"
            className={cn(
              roundButton,
              'h-11 w-11 gap-2 bg-surface-muted text-sm font-semibold text-ink hover:bg-line md:w-auto md:bg-inverse md:px-4 md:text-on-inverse md:hover:bg-inverse md:hover:opacity-90',
              queued && 'md:bg-surface-muted md:text-ink-muted',
            )}
            onClick={handleDownload}
            disabled={queued}
            aria-label={queued ? 'Added to Downloads' : `Download ${track.title}`}
          >
            <Download className="h-4 w-4 md:hidden" aria-hidden="true" />
            <span className="hidden md:inline">
              {queued ? 'In Downloads' : 'Download this'}
            </span>
          </button>
          <button
            type="button"
            className={cn(roundButton, 'h-11 w-9 text-ink-muted hover:text-ink sm:w-11')}
            aria-label="Close player"
            onClick={handleClose}
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
        {!failed && (
          // Phones and tablets: a slim seek bar under the controls.
          <div className="px-1 pt-1 md:hidden">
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
              className="block h-6 w-full cursor-pointer accent-brand"
            />
          </div>
        )}
      </div>
    </div>
  );
};
