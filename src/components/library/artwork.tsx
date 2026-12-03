/* eslint-disable @next/next/no-img-element */
import { cn } from '@/lib/utils';

type Props = {
  src?: string;
  size: number;
  className?: string;
};

/** Square podcast art on a solid tile, so a missing image still reads as a show. */
export const Artwork = ({ src, size, className }: Props) => (
  <span
    aria-hidden="true"
    className={cn('block shrink-0 overflow-hidden bg-inverse', className)}
    style={{ width: size, height: size }}
  >
    {src && (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    )}
  </span>
);
