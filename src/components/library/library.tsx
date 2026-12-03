'use client';
import Link from 'next/link';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import type { PlainPodcastStateType } from '@/models/user';
import type { PodcastV2 } from '@/types/podcasts';
import { useUserStore } from '@/hooks/useUserStore';
import { useToggleFavourite } from '@/hooks/useToggleFavourite';
import {
  getRecentDownloads,
  getSubscriptions,
  type LibraryDownload,
  type LibrarySubscription,
} from '@/lib/library';
import { cn } from '@/lib/utils';
import { Artwork } from './artwork';
import { formatDay, formatWhen } from './formatWhen';

type Props = {
  favouritePodcasts: PodcastV2[];
  initialInfo: PlainPodcastStateType[];
  /** Shown in place of the subscriptions grid when nothing is subscribed yet. */
  emptyState?: ReactNode;
};

type TabId = 'new' | 'subs' | 'history';

const podcastHref = (id: number | string) =>
  `/podcasts/v2/${encodeURIComponent(String(id))}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const textAction =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-ink-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

export const Library = ({ favouritePodcasts, initialInfo, emptyState }: Props) => {
  const liveInfo = useUserStore((state) => state.user?.info);
  const info = liveInfo ?? initialInfo;

  const subscriptions = getSubscriptions(favouritePodcasts, info);
  const downloads = getRecentDownloads(info, favouritePodcasts);
  const withNew = subscriptions.filter((s) => s.hasNew);
  const newCount = withNew.length;

  const [tab, setTab] = useState<TabId>(
    subscriptions.length === 0 ? 'subs' : 'new',
  );
  const baseId = useId();
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    new: null,
    subs: null,
    history: null,
  });

  const tabs: { id: TabId; label: string }[] = [
    { id: 'new', label: 'New episodes' },
    { id: 'subs', label: `Subscriptions (${subscriptions.length})` },
    { id: 'history', label: 'History' },
  ];

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((t) => t.id === tab);
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    const id = tabs[next].id;
    setTab(id);
    tabRefs.current[id]?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-3.5">
          <h1 className="text-[32px] font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
            Your library
          </h1>
          <span
            role="status"
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-semibold',
              newCount > 0
                ? 'bg-brand-soft text-brand-strong'
                : 'bg-success-tint text-success',
            )}
          >
            {newCount > 0
              ? `${plural(newCount, 'show')} with new episodes`
              : "You're all caught up"}
          </span>
        </div>
        <p className="max-w-2xl text-ink-muted">
          Files stay on the device you saved them to. We only remember the
          shows you subscribe to and which episodes you&apos;ve downloaded, so
          new ones stand out.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Library sections"
        className="flex flex-wrap gap-1 border-b border-line"
      >
        {tabs.map((t) => {
          const selected = t.id === tab;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={onTabKeyDown}
              className={cn(
                '-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-4 py-3 text-[15px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand',
                selected
                  ? 'border-brand text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
              {t.id === 'new' && newCount > 0 && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-strong">
                  {newCount}
                  <span className="sr-only"> {newCount === 1 ? 'show' : 'shows'}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${baseId}-panel-${t.id}`}
          aria-labelledby={`${baseId}-tab-${t.id}`}
          hidden={t.id !== tab}
          tabIndex={0}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          {t.id !== tab ? null : t.id === 'new' ? (
            <NewEpisodes
              shows={withNew}
              hasSubscriptions={subscriptions.length > 0}
            />
          ) : t.id === 'subs' ? (
            subscriptions.length === 0 ? (
              (emptyState ?? <NoSubscriptions />)
            ) : (
              <Subscriptions subscriptions={subscriptions} />
            )
          ) : (
            <History downloads={downloads} />
          )}
        </div>
      ))}
    </div>
  );
};

const NoSubscriptions = () => (
  <EmptyBox
    title="Your library is empty"
    body="Subscribe to a show and it will appear here, marked whenever it has new episodes since your last visit."
  />
);

const EmptyBox = ({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-1.5 rounded-ds-lg border border-dashed border-line-strong px-6 py-10 text-center">
    <h2 className="text-[17px] font-semibold">{title}</h2>
    <p className="max-w-md text-sm text-ink-muted">{body}</p>
    {children}
  </div>
);

const NewEpisodes = ({
  shows,
  hasSubscriptions,
}: {
  shows: LibrarySubscription[];
  hasSubscriptions: boolean;
}) => {
  const markPodcastSeen = useUserStore((state) => state.markPodcastSeen);

  if (shows.length === 0) {
    return (
      <EmptyBox
        title="You're all caught up"
        body={
          hasSubscriptions
            ? 'Shows you subscribe to will show up here when they have new episodes since your last visit.'
            : 'Subscribe to a show and it will show up here when it has new episodes.'
        }
      >
        {!hasSubscriptions && (
          <Link
            href="/"
            className="mt-2 inline-flex min-h-11 items-center rounded-full bg-brand-tint px-4 text-sm font-semibold text-brand-strong no-underline"
          >
            Find a podcast
          </Link>
        )}
      </EmptyBox>
    );
  }

  return (
    <section aria-label="New episodes" className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {shows.map(({ podcast }) => (
          <li
            key={podcast.id}
            className="flex flex-wrap items-center gap-3.5 rounded-ds-lg border border-line bg-surface-subtle px-4 py-3"
          >
            <Artwork src={podcast.image} size={44} className="rounded-ds-sm" />
            <span className="flex min-w-[160px] flex-1 flex-col gap-0.5">
              <Link
                href={podcastHref(podcast.id)}
                className="font-semibold text-ink no-underline hover:underline"
              >
                {podcast.title}
              </Link>
              <span className="text-[13px] text-ink-muted">
                New episodes since your last visit
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => void markPodcastSeen(podcast.id.toString())}
                aria-label={`Mark ${podcast.title} as seen`}
                className={textAction}
              >
                <Check aria-hidden="true" className="h-4 w-4" />
                Mark seen
              </button>
              <Link
                href={podcastHref(podcast.id)}
                className="inline-flex min-h-11 items-center rounded-full bg-brand-tint px-4 text-sm font-semibold text-brand-strong no-underline hover:bg-brand-soft"
              >
                View episodes
              </Link>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Subscriptions = ({
  subscriptions,
}: {
  subscriptions: LibrarySubscription[];
}) => (
  <section
    aria-label="Subscriptions"
    className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]"
  >
    {subscriptions.map(({ podcast, hasNew }) => (
      <SubscriptionCard key={podcast.id} podcast={podcast} hasNew={hasNew} />
    ))}
    <Link
      href="/"
      className="flex min-h-24 items-center justify-center gap-1.5 rounded-ds-lg border-[1.5px] border-dashed border-line-strong p-4 font-semibold text-brand-strong no-underline hover:bg-brand-tint"
    >
      <Plus aria-hidden="true" className="h-4 w-4" />
      Add a podcast
    </Link>
  </section>
);

const SubscriptionCard = ({ podcast, hasNew }: LibrarySubscription) => {
  const { favourited, toggleFavourite } = useToggleFavourite(
    podcast.id.toString(),
  );
  const updated = formatDay(podcast.newestItemPubdate);

  return (
    <div
      data-testid="library-subscription"
      className="flex items-center gap-3.5 rounded-ds-lg border border-line p-4"
    >
      <Artwork src={podcast.image} size={64} className="rounded-ds-md" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={podcastHref(podcast.id)}
          className="line-clamp-2 font-semibold text-ink no-underline hover:underline"
        >
          {podcast.title}
        </Link>
        {updated && (
          <span className="text-[13px] text-ink-muted" suppressHydrationWarning>
            Last updated {updated}
          </span>
        )}
        <span className="mt-1 flex flex-wrap items-center gap-2">
          {favourited && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 text-xs font-semibold text-success">
              <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
              Subscribed
            </span>
          )}
          {hasNew && (
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
              New episodes
            </span>
          )}
        </span>
      </div>
      <button
        type="button"
        onClick={() => void toggleFavourite()}
        aria-label={
          favourited
            ? `Unsubscribe from ${podcast.title}`
            : `Subscribe to ${podcast.title}`
        }
        aria-pressed={favourited}
        className={cn(
          textAction,
          'shrink-0 self-center',
          !favourited && 'font-semibold text-brand-strong hover:text-brand-strong',
        )}
      >
        {favourited ? 'Unsubscribe' : 'Subscribe'}
      </button>
    </div>
  );
};

const History = ({ downloads }: { downloads: LibraryDownload[] }) => {
  if (downloads.length === 0) {
    return (
      <EmptyBox
        title="No downloads yet"
        body="Episodes you download while signed in show up here, on every device you sign in on."
      />
    );
  }

  return (
    <section
      aria-label="Download history"
      className="overflow-x-auto rounded-ds-lg border border-line"
    >
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr className="bg-surface-subtle text-left text-ink-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              Episode
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Show
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Downloaded
            </th>
          </tr>
        </thead>
        <tbody>
          {downloads.map((item) => (
            <tr
              key={`${item.podcastId}-${item.episodeId}-${item.downloadedAt.getTime()}`}
              className="border-t border-line"
            >
              <td className="px-4 py-3 font-medium">
                {item.title ?? `Episode ${item.episodeId}`}
              </td>
              <td className="px-4 py-1.5">
                <Link
                  href={podcastHref(item.podcastId)}
                  className="inline-flex min-h-11 items-center text-ink-muted underline-offset-2 hover:text-ink hover:underline"
                >
                  {item.podcastTitle ?? 'Open podcast'}
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                <time
                  dateTime={item.downloadedAt.toISOString()}
                  suppressHydrationWarning
                >
                  {formatWhen(item.downloadedAt)}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
