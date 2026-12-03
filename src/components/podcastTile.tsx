/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { cn } from '@/lib/utils';

type Props = {
  id: number | string;
  title: string;
  image?: string;
  subtitle?: string;
  className?: string;
};

// Text never sits on raw artwork: a scrim darkens the bottom of the tile and
// the title only lives in that bottom part, so it stays readable on any art.
// The scrim is the same in light and dark theme because the art sets the ground.
const SCRIM =
  'linear-gradient(to top, rgba(2,6,23,0.88) 0%, rgba(2,6,23,0.55) 45%, rgba(2,6,23,0) 75%)';

export const PodcastTile = ({
  id,
  title,
  image,
  subtitle,
  className,
}: Props) => (
  <Link
    href={`/podcasts/v2/${encodeURIComponent(String(id))}`}
    className={cn(
      'group relative block aspect-square overflow-hidden rounded-2xl bg-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      className,
    )}
  >
    {image && (
      <img
        src={image}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
    )}
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{ background: SCRIM }}
    />
    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
      <span className="line-clamp-2 text-base font-semibold leading-snug text-white">
        {title}
      </span>
      {subtitle && (
        <span className="line-clamp-1 text-xs text-white/80">{subtitle}</span>
      )}
    </div>
  </Link>
);
