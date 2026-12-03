import Link from 'next/link';
import { PodcastSearchBar } from '../podcastSearchBar';

// Real search terms rather than made-up show names, so every chip lands on a
// results page with something in it.
const EXAMPLES = ['history', 'science', 'true crime', 'comedy'];

const searchHref = (term: string) =>
  `/search?${new URLSearchParams({ q: term }).toString()}`;

export function Hero() {
  return (
    <section className="w-full border-b border-line bg-surface-subtle">
      <div className="mx-auto flex max-w-[860px] flex-col items-center gap-5 px-4 pb-12 pt-10 sm:gap-[22px] sm:px-6 text-center sm:pb-[72px] sm:pt-[88px]">
        <span className="inline-flex items-center rounded-full border border-brand-tint-border bg-brand-tint px-3 py-1.5 text-xs font-medium text-brand-strong sm:px-3.5 sm:text-[13px]">
          Free and open source · No ads or tracking
          <span className="hidden sm:inline">&nbsp;· No account needed</span>
        </span>
        <h1 className="text-[clamp(38px,6vw,64px)] font-bold leading-[1.05] tracking-[-0.03em] text-ink">
          The easy way to download <br className="hidden sm:inline" />
          podcast MP3s
        </h1>
        <p className="max-w-[600px] text-[17px] leading-normal text-ink-muted sm:text-[19px]">
          Search any show, or paste an Apple Podcasts, Spotify or RSS link. Save
          single episodes or bulk download whole seasons for offline listening.
          No paywalls, no paid tier. Just downloads.
        </p>

        <div className="mt-2 w-full max-w-[720px]">
          <PodcastSearchBar
            autoFocus
            showButton
            size="lg"
            width="w-full"
            placeholder="Podcast name, or paste an Apple / Spotify / RSS link"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-muted sm:gap-2">
          <span>Try:</span>
          {EXAMPLES.map((term) => (
            <Link
              key={term}
              href={searchHref(term)}
              className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 text-sm sm:px-3.5 text-ink no-underline hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              {term}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
