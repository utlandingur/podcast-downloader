import Link from 'next/link';
import { Check, Library as LibraryIcon } from 'lucide-react';
import { LoginPortal } from '@/components/loginPortal';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import { PodcastTile } from '@/components/podcastTile';
import { GoogleIcon } from '@/components/ui/icons/googleIcon';
import type { TrendingPodcast } from '@/serverActions/lookupTrendingPodcasts';

const GITHUB_ISSUES_URL =
  'https://github.com/utlandingur/podcast-downloader/issues';

const primaryPill =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-[18px] text-[15px] font-semibold text-on-brand no-underline hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const secondaryPill =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-[18px] text-[15px] font-medium text-ink no-underline hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const StatePanel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-3 px-2 py-12 text-center sm:py-16">
    {children}
  </div>
);

/** Library visited without an account: what signing in adds, then one button. */
export const LibrarySignedOut = () => (
  <StatePanel>
    <span
      aria-hidden="true"
      className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint text-brand-strong"
    >
      <LibraryIcon className="h-6 w-6" />
    </span>
    <h1 className="text-[28px] font-bold tracking-[-0.02em]">
      Keep your podcasts in one place
    </h1>
    <ul className="flex flex-col gap-1.5 text-left text-[15px]">
      {[
        'See new episodes from shows you subscribe to',
        "Skip what you've already downloaded",
        'Your library on your phone and your laptop',
      ].map((line) => (
        <li key={line} className="flex items-center gap-2">
          <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-success" strokeWidth={2.6} />
          {line}
        </li>
      ))}
    </ul>
    <div className="mt-1">
      <LoginPortal
        trigger={
          <button type="button" className={primaryPill}>
            <span className="inline-flex rounded-full bg-surface">
              <GoogleIcon size={22} />
            </span>
            Continue with Google
          </button>
        }
      />
    </div>
    <p className="text-[13px] text-ink-muted">
      Free. We only store your email, your subscriptions and which episodes
      you&apos;ve downloaded.
    </p>
  </StatePanel>
);

/** Signed in, nothing subscribed: search plus trending shows to get started. */
export const LibraryEmpty = ({ trending }: { trending: TrendingPodcast[] }) => (
  <div className="flex flex-col items-center gap-4 rounded-ds-lg border border-dashed border-line-strong px-6 py-10 text-center">
    <h2 className="text-[22px] font-bold tracking-[-0.02em]">
      Your library is empty
    </h2>
    <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
      Subscribe to a show and it will appear here, marked whenever it has new
      episodes since your last visit.
    </p>
    <div className="w-full max-w-[420px] text-left">
      <PodcastSearchBar showButton />
    </div>
    {trending.length > 0 && (
      <div className="flex w-full flex-col items-center gap-2">
        <h3 className="text-[13px] font-semibold text-ink-muted">
          Trending podcasts
        </h3>
        <ul className="grid w-full max-w-[444px] grid-cols-2 gap-2.5 sm:grid-cols-4">
          {trending.map((podcast) => (
            <li key={podcast.id}>
              <PodcastTile
                id={podcast.id}
                title={podcast.title}
                image={podcast.image}
                className="rounded-ds-md [&_span]:text-xs"
              />
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

/** The library couldn't load. One retry, one way to report. */
export const LibraryError = ({ name }: { name?: string | null }) => (
  <StatePanel>
    <h1 className="text-[22px] font-bold tracking-[-0.02em]">
      {name ? `Sorry ${name}, your library didn't load` : "Your library didn't load"}
    </h1>
    <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
      It&apos;s probably a hiccup on our side. Try again; if it keeps
      happening, let me know on GitHub.
    </p>
    <div className="mt-1 flex flex-wrap justify-center gap-2">
      <Link href="/profile" className={primaryPill}>
        Try again
      </Link>
      <a
        href={GITHUB_ISSUES_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={secondaryPill}
      >
        Report it on GitHub
      </a>
    </div>
    <Link href="/" className="inline-flex min-h-11 items-center text-sm text-brand-strong">
      Back to home
    </Link>
  </StatePanel>
);
