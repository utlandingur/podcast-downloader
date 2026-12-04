/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';

type Props = {
  id: number | string;
  title: string;
  image?: string;
  subtitle?: string;
};

/** Compact show card: artwork, then the title and author underneath it. */
export const PodcastCard = ({ id, title, image, subtitle }: Props) => (
  <Link
    href={`/podcasts/v2/${encodeURIComponent(String(id))}`}
    className="group flex flex-col gap-2 rounded-ds-md text-left no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
  >
    <span className="block aspect-square overflow-hidden rounded-ds-md bg-surface-muted">
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      )}
    </span>
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:underline">
        {title}
      </span>
      {subtitle && (
        <span className="truncate text-[13px] text-ink-muted">{subtitle}</span>
      )}
    </span>
  </Link>
);

/** Grid for PodcastCards: 3 across on phones, 6 on wide screens. */
export const podcastCardGrid =
  'grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-5 md:grid-cols-6';
