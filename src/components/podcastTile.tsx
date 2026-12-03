/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { cn } from '@/lib/utils';

type Props = {
  id: number | string;
  title: string;
  image?: string;
  /** One meta line under the title, e.g. "Publisher · Category". */
  subtitle?: string;
  /** Bottom row: mono count on the left, "See episodes" pill on the right. */
  count?: string;
  showCta?: boolean;
  /** Accessible name for the link when it should say more than the title. */
  ariaLabel?: string;
  size?: 'md' | 'lg';
  className?: string;
};

// Text never sits on raw artwork: the .ds-scrim gradient darkens the bottom of
// the tile and the text only lives in that bottom part, so it stays readable
// on any art. It's the same in light and dark theme because the art sets the
// ground, which is also why the text colours here are fixed, not themed.
export const PodcastTile = ({
  id,
  title,
  image,
  subtitle,
  count,
  showCta,
  ariaLabel,
  size = 'md',
  className,
}: Props) => (
  <Link
    href={`/podcasts/v2/${encodeURIComponent(String(id))}`}
    aria-label={ariaLabel}
    className={cn(
      'group relative block aspect-square overflow-hidden rounded-ds-lg bg-inverse text-left text-on-artwork no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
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
    <span aria-hidden="true" className="ds-scrim absolute inset-0" />
    <span
      className={cn(
        'absolute inset-x-0 bottom-0 flex flex-col',
        size === 'lg' ? 'gap-1 p-4' : 'gap-[3px] p-3.5',
      )}
    >
      <span
        className={cn(
          'line-clamp-2 font-bold leading-[1.2] tracking-[-0.01em]',
          size === 'lg' ? 'text-lg' : 'text-[17px]',
        )}
      >
        {title}
      </span>
      {subtitle && (
        <span className="line-clamp-1 text-[13px] text-slate-200">
          {subtitle}
        </span>
      )}
      {(count || showCta) && (
        <span className="mt-1.5 flex items-center justify-between gap-2">
          <span className="truncate font-mono text-xs text-slate-300">
            {count}
          </span>
          {showCta && (
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold text-slate-900">
              See episodes
            </span>
          )}
        </span>
      )}
    </span>
  </Link>
);
