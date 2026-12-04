'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Heart, ListChecks, Lock, Rss, Search, X } from 'lucide-react';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import type { PodcastV2 } from '@/types/podcasts';
import { useToggleFavourite } from '@/hooks/useToggleFavourite';
import { LoginPortal } from '@/components/loginPortal';
import { cn } from '@/lib/utils';
import { pill } from './styles';

type Props = {
  podcast: Pick<
    PodcastV2,
    'id' | 'title' | 'image' | 'episodeCount' | 'newestItemPubdate' | 'feedUrl' | 'link'
  >;
  isLoggedIn: boolean;
  /** Episodes out since the last visit (signed-in subscribers only). */
  newCount?: number;
  onSelectNew?: () => void;
};

const DAY = 24 * 60 * 60 * 1000;

const formatUpdated = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const time = new Date(value as string | Date).getTime();
  if (!Number.isFinite(time) || time <= 0) return null;
  const days = Math.floor((Date.now() - time) / DAY);
  if (days <= 0) return 'Updated today';
  if (days === 1) return 'Updated yesterday';
  if (days < 30) return `Updated ${days} days ago`;
  return `Updated ${new Date(time).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
};

// Secondary pill on the dark show header: translucent on phones, white from sm.
const onArtButton =
  'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/40 bg-white/[0.14] px-[18px] text-[15px] font-semibold text-on-artwork transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-none sm:border-white/80 sm:bg-white sm:font-medium sm:text-[#0f172a] sm:hover:bg-white/90';

// Round translucent button in the phone top bar.
const roundOnArt =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.14] text-on-artwork transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * Show header: the artwork blurred as a backdrop under a full scrim, the crisp
 * artwork beside the title, then the page's main actions.
 */
export const PodcastHeader = ({
  podcast,
  isLoggedIn,
  newCount = 0,
  onSelectNew,
}: Props) => {
  const { favourited, toggleFavourite } = useToggleFavourite(
    podcast.id.toString(),
  );
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  // Back to the search icon once the box closes, so focus isn't lost.
  const closeSearch = () => {
    setSearchOpen(false);
    requestAnimationFrame(() => searchButtonRef.current?.focus());
  };
  const [artFailed, setArtFailed] = useState(!podcast.image);
  const [updated, setUpdated] = useState<string | null>(null);

  // Relative dates depend on "now": work them out after mount.
  useEffect(() => {
    setUpdated(formatUpdated(podcast.newestItemPubdate));
  }, [podcast.newestItemPubdate]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const officialUrl = podcast.link?.startsWith('http') ? podcast.link : undefined;
  const feedUrl = podcast.feedUrl?.startsWith('http') ? podcast.feedUrl : undefined;

  const copyRss = async () => {
    if (!feedUrl) return;
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2600);
    } catch {
      window.open(feedUrl, '_blank', 'noopener');
    }
  };

  const meta = [
    podcast.episodeCount
      ? `${podcast.episodeCount} ${podcast.episodeCount === 1 ? 'episode' : 'episodes'}`
      : null,
    updated,
  ].filter(Boolean);

  const artwork = artFailed ? (
    <div
      aria-hidden="true"
      className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[14px] bg-inverse text-2xl font-bold text-on-inverse sm:h-40 sm:w-40 sm:rounded-ds-xl sm:text-4xl"
    >
      {podcast.title.slice(0, 2).toUpperCase()}
    </div>
  ) : (
    <img
      src={podcast.image}
      alt={`Artwork for ${podcast.title}`}
      width={160}
      height={160}
      onError={() => setArtFailed(true)}
      className="h-[88px] w-[88px] shrink-0 rounded-[14px] object-cover shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] sm:h-40 sm:w-40 sm:rounded-ds-xl sm:shadow-[0_20px_40px_-20px_rgba(0,0,0,0.7)]"
    />
  );

  const subscribeButton = isLoggedIn ? (
    <button
      type="button"
      onClick={toggleFavourite}
      aria-pressed={favourited}
      className={onArtButton}
    >
      <Heart
        aria-hidden="true"
        className={cn(
          'h-[18px] w-[18px]',
          favourited && 'fill-current sm:fill-[#2563eb] sm:text-[#2563eb]',
        )}
      />
      {favourited ? 'Subscribed' : 'Subscribe'}
    </button>
  ) : (
    <LoginPortal
      trigger={
        <button type="button" className={onArtButton}>
          <Lock aria-hidden="true" className="h-[18px] w-[18px]" />
          Subscribe
        </button>
      }
    />
  );

  return (
    <section className="relative isolate w-full overflow-hidden bg-inverse text-on-artwork">
      {!artFailed && (
        <img
          src={podcast.image}
          alt=""
          aria-hidden="true"
          className="absolute -inset-10 -z-20 h-[calc(100%+80px)] w-[calc(100%+80px)] max-w-none object-cover blur-[28px] saturate-[1.2] sm:blur-[36px]"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--ds-scrim)_0%,var(--ds-scrim-mid)_100%)]"
      />
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 pb-5 pt-3 sm:px-6 sm:pb-10 sm:pt-10">
        {/* Phones: the site header is hidden here, so this bar replaces it. */}
        {searchOpen ? (
          <div
            className="flex items-center gap-2 sm:hidden"
            onKeyDown={(event) => {
              if (event.key === 'Escape') closeSearch();
            }}
          >
            <div className="min-w-0 flex-1">
              <PodcastSearchBar
                autoFocus
                width="w-full"
                size="md"
                showButton={false}
                placeholder="Search or paste a link"
              />
            </div>
            <button
              type="button"
              aria-label="Close search"
              className={roundOnArt}
              onClick={closeSearch}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-[44px_1fr_44px] items-center sm:hidden">
          <Link href="/" aria-label="Back" className={roundOnArt}>
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className="justify-self-center text-[17px] font-bold text-on-artwork no-underline"
          >
            PodcastToMp3
          </Link>
          <button
            ref={searchButtonRef}
            type="button"
            aria-label="Search podcasts"
            className={roundOnArt}
            onClick={() => setSearchOpen(true)}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        )}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-3.5 gap-y-4 sm:gap-x-7">
          <div className="sm:row-span-2 sm:self-center">
            {officialUrl ? (
              <a
                href={officialUrl}
                target="_blank"
                rel="noreferrer"
                className="block rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:rounded-ds-xl"
                title="Visit the show's website"
              >
                {artwork}
              </a>
            ) : (
              artwork
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1 self-end sm:gap-2.5">
            <span className="hidden text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-on-dark-muted sm:block">
              Podcast
            </span>
            <h1 className="m-0 line-clamp-2 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[44px] sm:leading-[1.1]">
              {podcast.title}
            </h1>
            {meta.length > 0 && (
              <p className="m-0 text-[13px] text-on-artwork opacity-90 sm:text-[15px]">
                {meta.join(' · ')}
              </p>
            )}
          </div>
          <div className="col-span-2 flex flex-wrap gap-2 self-start sm:col-span-1 sm:col-start-2 sm:gap-2.5">
            {newCount > 0 && onSelectNew && (
              <button
                type="button"
                onClick={onSelectNew}
                className={cn(pill.primary, 'flex-1 sm:flex-none')}
              >
                <ListChecks aria-hidden="true" className="h-[18px] w-[18px]" />
                Select {newCount} new
              </button>
            )}
            {subscribeButton}
            {feedUrl && (
              <button
                type="button"
                onClick={copyRss}
                className={cn(onArtButton, 'hidden sm:inline-flex')}
              >
                <Rss aria-hidden="true" className="h-[18px] w-[18px]" />
                {copied ? 'RSS link copied' : 'Copy RSS link'}
              </button>
            )}
            <span className="sr-only" role="status">
              {copied ? 'RSS link copied' : ''}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
