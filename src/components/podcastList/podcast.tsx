import { cn } from '@/lib/utils';
import { CSSProperties } from 'react';
import Link from 'next/link';
import React from 'react';
import { FavouriteToggle } from './favouriteToggle';
import { Artwork } from '@/components/library/artwork';

type Props = {
  title: string;
  id: number;
  style: CSSProperties;
  showBorder: boolean;
  image: string;
};

export const Podcast = React.memo(
  ({ title, style, showBorder, image, id }: Props) => {
    return (
      <div
        style={style}
        className={cn(
          'flex w-full items-center gap-3.5 px-4',
          showBorder && 'border-b border-line',
        )}
      >
        <Artwork src={image} size={64} className="rounded-ds-md" />
        <p className="line-clamp-2 min-w-0 flex-1 text-left font-semibold text-ink">
          {title}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/podcasts/v2/${JSON.stringify(id)}`}
            aria-label={`Go to podcast ${title}`}
            className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-ink no-underline hover:bg-surface-subtle"
          >
            View
          </Link>
          <FavouriteToggle id={id} />
        </div>
      </div>
    );
  },
);

Podcast.displayName = 'Podcast Info';
