import Link from 'next/link';
import { cn } from '@/lib/utils';
import { getPageItems } from '@/lib/pagination';

type Props = {
  currentPage: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  /** Line under the buttons, e.g. "Page 2 of 5 · showing 13–24 of 60 shows". */
  summary?: string;
  className?: string;
};

const itemClass =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 text-[15px] font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const idleClass = 'border-line-strong bg-surface text-ink hover:bg-surface-muted';
const stepClass = 'px-4 font-normal';

export const Pagination = ({
  currentPage,
  totalPages,
  hrefForPage,
  summary,
  className,
}: Props) => {
  const items = getPageItems(currentPage, totalPages);
  if (items.length === 0) return null;

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label="Search result pages"
      className={cn('flex flex-col items-center gap-3', className)}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {hasPrev ? (
          <Link
            href={hrefForPage(currentPage - 1)}
            className={cn(itemClass, idleClass, stepClass)}
            rel="prev"
          >
            <span aria-hidden="true">←</span> Prev
          </Link>
        ) : (
          <span
            className={cn(itemClass, stepClass, 'border-line-strong bg-surface text-ink-subtle opacity-60')}
            aria-hidden="true"
          >
            ← Prev
          </span>
        )}

        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${index}`}
              className="inline-flex h-11 min-w-7 items-center justify-center text-[15px] text-ink-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : item === currentPage ? (
            <span
              key={item}
              aria-current="page"
              className={cn(itemClass, 'border-inverse bg-inverse text-on-inverse')}
            >
              {item}
            </span>
          ) : (
            <Link
              key={item}
              href={hrefForPage(item)}
              aria-label={`Page ${item}`}
              className={cn(itemClass, idleClass)}
            >
              {item}
            </Link>
          ),
        )}

        {hasNext ? (
          <Link
            href={hrefForPage(currentPage + 1)}
            className={cn(itemClass, idleClass, stepClass)}
            rel="next"
          >
            Next <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span
            className={cn(itemClass, stepClass, 'border-line-strong bg-surface text-ink-subtle opacity-60')}
            aria-hidden="true"
          >
            Next →
          </span>
        )}
      </div>
      {summary && <p className="text-sm text-ink-muted">{summary}</p>}
    </nav>
  );
};
