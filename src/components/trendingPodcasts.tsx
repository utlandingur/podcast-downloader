import { lookupTrendingPodcasts } from '@/serverActions/lookupTrendingPodcasts';
import { PodcastTile } from './podcastTile';
import { Container } from './container';

export async function TrendingPodcasts() {
  const trending = await lookupTrendingPodcasts(12);
  if (trending.length === 0) return null;

  return (
    <section aria-labelledby="trending-heading" className="w-full">
      <Container className="mx-auto flex max-w-6xl flex-col gap-4 text-left md:px-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="trending-heading" className="text-xl font-semibold">
            Trending podcasts
          </h2>
          <a
            href="https://podcastindex.org/"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            From Podcast Index
          </a>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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
      </Container>
    </section>
  );
}
