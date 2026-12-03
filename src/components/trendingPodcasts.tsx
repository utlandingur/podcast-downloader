import { lookupTrendingPodcasts } from '@/serverActions/lookupTrendingPodcasts';
import { PodcastTile } from './podcastTile';

export async function TrendingPodcasts() {
  const trending = await lookupTrendingPodcasts(12);
  if (trending.length === 0) return null;

  return (
    <section
      aria-labelledby="trending-heading"
      className="mx-auto w-full max-w-page px-6 pb-[72px] pt-10 text-left"
    >
      <div className="mb-[18px] flex items-baseline justify-between gap-3">
        <h2 id="trending-heading" className="text-xl font-semibold text-ink">
          Trending podcasts
        </h2>
        <a
          href="https://podcastindex.org/"
          target="_blank"
          rel="noreferrer"
          className="text-[13px] text-ink-subtle no-underline hover:underline"
        >
          From Podcast Index
        </a>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] sm:gap-5">
        {trending.map((podcast) => (
          <li key={podcast.id}>
            <PodcastTile
              id={podcast.id}
              title={podcast.title}
              image={podcast.image}
              subtitle={podcast.author}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
