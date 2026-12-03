import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { geistMono, geistSans } from '@/app/fonts';
import { Button } from '@/components/ui/button';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import { PodcastTile } from '@/components/podcastTile';
import { Pagination } from '@/components/pagination';
import { searchPodcastsV2 } from '@/lib/api/podcasts';
import { getPageRange } from '@/lib/pagination';
import type { PodcastV2 } from '@/types/podcasts';

const PER_PAGE = 12;
const MAX_RESULTS = 60;
const SUGGESTIONS = ['history', 'science', 'comedy', 'true crime', 'news'];

type SearchParams = Promise<{ q?: string | string[]; page?: string | string[] }>;

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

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

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const q = first(params.q);

  let results: PodcastV2[] = [];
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

  return (
    <main
      className={`${geistSans.variable} ${geistMono.variable} mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-16 pt-4 antialiased`}
    >
      <Link href="/" className="w-fit">
        <Button className="text-muted-foreground" variant="link">
          <ArrowLeft className="h-6 w-6" />
          Back
        </Button>
      </Link>

      <div className="flex flex-col items-center gap-6">
        <h1 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          {q ? <>Results for “{q}”</> : 'Search podcasts'}
        </h1>
        <PodcastSearchBar
          showButton
          width="w-full max-w-2xl"
          initialValue={q}
          inputClassName="h-12 rounded-full bg-background/80 shadow-md"
          buttonClassName="h-12 rounded-full px-6"
        />
      </div>

      {failed && (
        <p role="alert" className="text-center text-muted-foreground">
          Something went wrong searching for podcasts. Please try again in a
          moment.
        </p>
      )}

      {!failed && q && total === 0 && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-lg font-medium">No shows match “{q}”.</p>
          <p className="text-muted-foreground">
            Check the spelling, try fewer words, or paste a link to the show.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <Link
                key={suggestion}
                href={searchHref(suggestion)}
                className="inline-flex h-11 items-center rounded-full border border-border px-4 text-sm hover:bg-accent"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      )}

      {total > 0 && (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {totalPages > 1
              ? `Showing ${from}–${to} of ${total} shows`
              : `${total} ${total === 1 ? 'show' : 'shows'}`}
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pageResults.map((podcast) => (
              <li key={podcast.id}>
                <PodcastTile
                  id={podcast.id}
                  title={podcast.title}
                  image={podcast.image}
                  subtitle={
                    podcast.episodeCount
                      ? `${podcast.episodeCount} episodes`
                      : undefined
                  }
                />
              </li>
            ))}
          </ul>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            hrefForPage={(target) => searchHref(q, target)}
          />
        </>
      )}
    </main>
  );
}
