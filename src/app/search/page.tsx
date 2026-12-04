import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ChevronRight, SearchX } from 'lucide-react';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import { PodcastCard, podcastCardGrid } from '@/components/podcastCard';
import { Pagination } from '@/components/pagination';
import { searchPodcastsV2 } from '@/lib/api/podcasts';
import { getPageRange } from '@/lib/pagination';
import { cn } from '@/lib/utils';
import { lookupTrendingPodcasts } from '@/serverActions/lookupTrendingPodcasts';
import type { PodcastV2 } from '@/types/podcasts';

const PER_PAGE = 20;
const MAX_RESULTS = 60;
const SUGGESTIONS = ['history', 'science', 'comedy', 'true crime', 'news'];

type SearchParams = Promise<{
  q?: string | string[];
  page?: string | string[];
}>;

// Podcast Index sends these with every feed; the shared type doesn't list them.
type SearchHit = PodcastV2 & {
  author?: string;
  categories?: Record<string, string> | null;
};

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

const categoriesOf = (podcast: SearchHit) =>
  podcast.categories ? Object.values(podcast.categories).filter(Boolean) : [];

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const q = first((await searchParams).q);
  return {
    title: q ? `Search results for “${q}”` : 'Search podcasts',
    robots: { index: false, follow: true },
  };
}

const searchHref = (q: string, page?: number) => {
  const params = new URLSearchParams({ q });
  if (page && page > 1) params.set('page', String(page));
  return `/search?${params.toString()}`;
};

const chipClass =
  'inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-medium no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const episodesLabel = (count?: number) =>
  count ? `${count} ${count === 1 ? 'episode' : 'episodes'}` : undefined;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const q = first(params.q);

  let results: SearchHit[] = [];
  let failed = false;
  if (q) {
    try {
      results = (await searchPodcastsV2(q, MAX_RESULTS)) ?? [];
    } catch {
      failed = true;
    }
  }

  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const requestedPage = Number.parseInt(first(params.page) || '1', 10);
  const page = Math.min(
    Math.max(Number.isFinite(requestedPage) ? requestedPage : 1, 1),
    totalPages,
  );
  const pageResults = results.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const { from, to } = getPageRange(page, PER_PAGE, total);
  const capped = total >= MAX_RESULTS;

  // No query yet: show what's trending so the page is never empty.
  const trending = q ? [] : await lookupTrendingPodcasts(12);

  return (
    <main className="mx-auto flex w-full max-w-page flex-col gap-[22px] px-6 pb-20 pt-8 text-ink">
      {/* From md up the header holds the search box (as in the design). */}
      <div className="md:hidden">
        <PodcastSearchBar showButton width="w-full" initialValue={q} />
      </div>

      {failed && (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-[20px] border border-line bg-surface-subtle px-6 py-12 text-center"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-danger-tint text-danger"
          >
            <AlertTriangle className="h-[26px] w-[26px]" />
          </span>
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">
            Something went wrong searching for podcasts
          </h1>
          <p className="max-w-[440px] text-[15px] leading-normal text-ink-muted">
            Please try again in a moment. Pasting a show&apos;s link still
            works.
          </p>
          <Link
            href={searchHref(q)}
            className="mt-1 inline-flex min-h-11 items-center rounded-full bg-brand px-[18px] text-[15px] font-semibold text-on-brand no-underline hover:bg-brand-strong"
          >
            Try again
          </Link>
        </div>
      )}

      {!failed && (
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[26px] font-bold tracking-[-0.02em] sm:text-[32px]">
            {q ? <>Results for “{q}”</> : 'Trending podcasts'}
          </h1>
          {(!q || total > 0) && (
          <p className="text-[15px] text-ink-muted">
            {!q
              ? 'Trending on Podcast Index right now. Pick a show to see its episodes.'
              : capped
                  ? `The ${MAX_RESULTS} closest matches. Pick a show to see its episodes.`
                  : `${total} ${total === 1 ? 'show' : 'shows'}. Pick one to see its episodes.`}
          </p>
          )}
        </div>
      )}

      {!failed && q && total === 0 && (
        <div className="flex flex-col items-center gap-2.5 rounded-[20px] border border-dashed border-line-strong px-6 py-14 text-center">
          <SearchX aria-hidden="true" className="h-10 w-10 text-ink-subtle" strokeWidth={1.8} />
          <p className="text-[19px] font-semibold">No shows match “{q}”</p>
          <p className="max-w-[460px] text-[15px] text-ink-muted">
            Paste the show&apos;s link from Apple Podcasts, Spotify or its
            website instead, or check the spelling.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <Link
                key={suggestion}
                href={searchHref(suggestion)}
                className={cn(chipClass, 'border-line bg-surface font-normal text-ink hover:border-line-strong')}
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      )}

      {total > 0 && (
        <ul className="flex max-w-3xl flex-col divide-y divide-line overflow-hidden rounded-ds-lg border border-line">
          {pageResults.map((podcast) => {
            const meta = [
              podcast.author,
              categoriesOf(podcast).slice(0, 2).join(', '),
            ].filter(Boolean);
            const count = episodesLabel(podcast.episodeCount);
            return (
              <li key={podcast.id}>
                <Link
                  href={`/podcasts/v2/${encodeURIComponent(String(podcast.id))}`}
                  className="group flex items-center gap-3.5 bg-surface px-3.5 py-3 no-underline hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:gap-4 sm:px-4"
                >
                  <span className="h-16 w-16 shrink-0 overflow-hidden rounded-ds-md bg-surface-muted sm:h-[72px] sm:w-[72px]">
                    {podcast.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={podcast.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-2 text-base font-semibold leading-snug text-ink group-hover:underline">
                      {podcast.title}
                    </span>
                    {meta.length > 0 && (
                      <span className="truncate text-sm text-ink-muted">
                        {meta.join(' · ')}
                      </span>
                    )}
                    {count && (
                      <span className="font-mono text-[13px] text-ink-subtle">{count}</span>
                    )}
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="hidden h-5 w-5 shrink-0 text-ink-subtle sm:block"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {!q && trending.length > 0 && (
        <ul className={podcastCardGrid}>
          {trending.map((podcast) => (
            <li key={podcast.id} className="min-w-0">
              <PodcastCard
                id={podcast.id}
                title={podcast.title}
                image={podcast.image}
                subtitle={podcast.author}
              />
            </li>
          ))}
        </ul>
      )}

      {total > 0 && (
        <Pagination
          className="mt-3"
          currentPage={page}
          totalPages={totalPages}
          hrefForPage={(target) => searchHref(q, target)}
          summary={`Showing ${from}–${to} of ${total}`}
        />
      )}
    </main>
  );
}
