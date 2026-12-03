import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPageItems } from '@/lib/pagination';

type Props = {
  currentPage: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  className?: string;
};

const itemClass =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const Pagination = ({
  currentPage,
  totalPages,
  hrefForPage,
  className,
}: Props) => {
  const items = getPageItems(currentPage, totalPages);
  if (items.length === 0) return null;

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label="Search result pages"
      className={cn('flex flex-wrap items-center justify-center gap-1', className)}
    >
      {hasPrev ? (
        <Link
          href={hrefForPage(currentPage - 1)}
          className={cn(itemClass, 'gap-1 hover:bg-accent')}
          rel="prev"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Prev
        </Link>
      ) : (
        <span className={cn(itemClass, 'gap-1 text-muted-foreground/50')} aria-hidden="true">
          <ChevronLeft className="h-4 w-4" />
          Prev
        </span>
      )}

      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span
            key={`ellipsis-${index}`}
            className={cn(itemClass, 'text-muted-foreground')}
            aria-hidden="true"
          >
            …
          </span>
        ) : item === currentPage ? (
          <span
            key={item}
            aria-current="page"
            className={cn(itemClass, 'bg-foreground text-background')}
          >
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={hrefForPage(item)}
            aria-label={`Page ${item}`}
            className={cn(itemClass, 'hover:bg-accent')}
          >
            {item}
          </Link>
        ),
      )}

      {hasNext ? (
        <Link
          href={hrefForPage(currentPage + 1)}
          className={cn(itemClass, 'gap-1 hover:bg-accent')}
          rel="next"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(itemClass, 'gap-1 text-muted-foreground/50')} aria-hidden="true">
          Next
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
};
