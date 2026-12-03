'use client';
import Link from 'next/link';
import { Check } from 'lucide-react';
import type { PlainPodcastStateType } from '@/models/user';
import type { PodcastV2 } from '@/types/podcasts';
import { useUserStore } from '@/hooks/useUserStore';
import { getRecentDownloads, getSubscriptions } from '@/lib/library';
import { Image } from '@/components/ui/image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FavouriteToggle } from '@/components/podcastList/favouriteToggle';

type Props = {
  favouritePodcasts: PodcastV2[];
  initialInfo: PlainPodcastStateType[];
};

export const Library = ({ favouritePodcasts, initialInfo }: Props) => {
  const liveInfo = useUserStore((state) => state.user?.info);
  const markPodcastSeen = useUserStore((state) => state.markPodcastSeen);
  const info = liveInfo ?? initialInfo;

  const subscriptions = getSubscriptions(favouritePodcasts, info);
  const downloads = getRecentDownloads(info, favouritePodcasts);
  const newCount = subscriptions.filter((s) => s.hasNew).length;

  return (
    <div className="flex w-full max-w-[720px] flex-col gap-6 text-left">
      <section
        aria-labelledby="subscriptions-heading"
        className="rounded-xl border border-border/60 p-4"
      >
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 id="subscriptions-heading" className="text-lg font-semibold">
            Subscriptions
          </h2>
          {newCount > 0 && (
            <span className="text-sm text-muted-foreground">
              {newCount} with new episodes since your last visit
            </span>
          )}
        </div>
        {subscriptions.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Tap the heart on a podcast to follow it here.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {subscriptions.map(({ podcast, hasNew }) => (
              <li
                key={podcast.id}
                className="flex items-center gap-3 py-3"
                data-testid="library-subscription"
              >
                <Image
                  src={podcast.image}
                  alt=""
                  height={56}
                  width={56}
                  className="shrink-0 rounded-md"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-medium">{podcast.title}</p>
                  {hasNew && <Badge className="mt-1">New episodes</Badge>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {hasNew && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void markPodcastSeen(podcast.id.toString())}
                      aria-label={`Mark ${podcast.title} as seen`}
                    >
                      <Check className="h-4 w-4" />
                      <span className="hidden sm:inline">Mark seen</span>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/podcasts/v2/${podcast.id}`}>View</Link>
                  </Button>
                  <FavouriteToggle id={podcast.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="history-heading"
        className="rounded-xl border border-border/60 p-4"
      >
        <h2 id="history-heading" className="mb-2 text-lg font-semibold">
          Recent downloads
        </h2>
        {downloads.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Episodes you download while signed in show up here.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {downloads.map((item) => (
              <li
                key={`${item.podcastId}-${item.episodeId}-${item.downloadedAt.getTime()}`}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1">
                    {item.title ?? `Episode ${item.episodeId}`}
                  </p>
                  <Link
                    href={`/podcasts/v2/${item.podcastId}`}
                    className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                  >
                    {item.podcastTitle ?? 'Open podcast'}
                  </Link>
                </div>
                <time
                  dateTime={item.downloadedAt.toISOString()}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {item.downloadedAt.toLocaleDateString()}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
