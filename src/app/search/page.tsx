import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, SearchX } from 'lucide-react';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import { PodcastTile } from '@/components/podcastTile';
import { Pagination } from '@/components/pagination';
import { searchPodcastsV2 } from '@/lib/api/podcasts';
import { getPageRange } from '@/lib/pagination';
import { cn } from '@/lib/utils';
import { lookupTrendingPodcasts } from '@/serverActions/lookupTrendingPodcasts';
import type { PodcastV2 } from '@/types/podcasts';

const PER_PAGE = 12;
const MAX_RESULTS = 60;
const MAX_CATEGORIES = 7;
const SUGGESTIONS = ['history', 'science', 'comedy', 'true crime', 'news'];

type SearchParams = Promise<{
  q?: string | string[];
  page?: string | string[];
  cat?: string | string[];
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

const searchHref = (q: string, page?: number, cat?: string) => {
  const params = new URLSearchParams({ q });
  if (cat) params.set('cat', cat);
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

  // Category chips: the most common categories among these results.
  const categoryCounts = new Map<string, number>();
  for (const podcast of results) {
    for (const category of categoriesOf(podcast)) {
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    }
  }
  const categories = [...categoryCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_CATEGORIES)
    .map(([name]) => name);
  const requestedCat = first(params.cat);
  const cat = categories.includes(requestedCat) ? requestedCat : '';
  const filtered = cat
    ? results.filter((podcast) => categoriesOf(podcast).includes(cat))
    : results;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const requestedPage = Number.parseInt(first(params.page) || '1', 10);
  const page = Math.min(
    Math.max(Number.isFinite(requestedPage) ? requestedPage : 1, 1),
    totalPages,
  );
  const pageResults = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const { from, to } = getPageRange(page, PER_PAGE, total);
  const noun = total === 1 ? 'show' : 'shows';

  // No query yet: show what's trending so the page is never empty.
  const trending = q ? [] : await lookupTrendingPodcasts(12);

  return (
    <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-[22px] px-6 pb-20 pt-8 text-ink">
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
            {q ? (
              <>
                {total} {noun} for “{q}”
              </>
            ) : (
              'Popular podcasts'
            )}
          </h1>
          <p className="text-[15px] text-ink-muted">
            {q
              ? 'Shows come from public podcast directories. Pick one to see every episode.'
              : 'Trending on Podcast Index right now. Search above, or pick one to see every episode.'}
          </p>
        </div>
      )}

      {categories.length > 1 && (
        <div
          role="group"
          aria-label="Category"
          className="flex flex-wrap gap-2 border-b border-line pb-1.5"
        >
          {['', ...categories].map((name) => {
            const active = name === cat;
            return (
              <Link
                key={name || 'all'}
                href={searchHref(q, 1, name)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  chipClass,
                  active
                    ? 'border-inverse bg-inverse text-on-inverse'
                    : 'border-line-strong bg-surface text-ink-muted hover:text-ink',
                )}
              >
                {name || 'All'}
              </Link>
            );
          })}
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
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-5">
          {pageResults.map((podcast) => {
            const count = episodesLabel(podcast.episodeCount);
            const meta = [podcast.author, categoriesOf(podcast)[0]]
              .filter(Boolean)
              .join(' · ');
            return (
              <li key={podcast.id}>
                <PodcastTile
                  id={podcast.id}
                  title={podcast.title}
                  image={podcast.image}
                  subtitle={meta || undefined}
                  count={count}
                  showCta
                  size="lg"
                  ariaLabel={[`See episodes of ${podcast.title}`, podcast.author, count]
                    .filter(Boolean)
                    .join(', ')}
                />
              </li>
            );
          })}
        </ul>
      )}

      {!q && trending.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-5">
          {trending.map((podcast) => (
            <li key={podcast.id}>
              <PodcastTile
                id={podcast.id}
                title={podcast.title}
                image={podcast.image}
                subtitle={podcast.author}
                showCta
                size="lg"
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
          hrefForPage={(target) => searchHref(q, target, cat)}
          summary={`Page ${page} of ${totalPages} · showing ${from}–${to} of ${total} shows`}
        />
      )}
    </main>
  );
}
