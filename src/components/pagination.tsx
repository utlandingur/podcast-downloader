import Link from 'next/link';
import { cn } from '@/lib/utils';
import { getPageItems } from '@/lib/pagination';

type Props = {
  currentPage: number;
  totalPages: number;
  /** Pages are links… */
  hrefForPage?: (page: number) => string;
  /** …or buttons, for pages kept in component state. */
  onPageChange?: (page: number) => void;
  /** Name of the navigation landmark. */
  label?: string;
  /** Line under the buttons, e.g. "Page 2 of 5 · showing 13–24 of 60 shows". */
  summary?: string;
  className?: string;
};

const itemClass =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 text-[15px] font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const idleClass = 'border-line-strong bg-surface text-ink hover:bg-surface-muted';
const stepClass = 'px-4 font-normal';

type PageLinkProps = {
  page: number;
  to: Pick<Props, 'hrefForPage' | 'onPageChange'>;
  className: string;
  children: React.ReactNode;
  rel?: string;
  'aria-label'?: string;
};

// One way to reach a page: a link when there's a URL, else a button.
const PageLink = ({ page, to, className, children, ...rest }: PageLinkProps) =>
  to.hrefForPage ? (
    <Link href={to.hrefForPage(page)} className={className} {...rest}>
      {children}
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => to.onPageChange?.(page)}
      className={className}
      aria-label={rest['aria-label']}
    >
      {children}
    </button>
  );

export const Pagination = ({
  currentPage,
  totalPages,
  hrefForPage,
  onPageChange,
  label = 'Search result pages',
  summary,
  className,
}: Props) => {
  const to = { hrefForPage, onPageChange };

  const items = getPageItems(currentPage, totalPages);
  if (items.length === 0) return null;

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label={label}
      className={cn('flex flex-col items-center gap-3', className)}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {hasPrev ? (
          <PageLink
            to={to}
            page={currentPage - 1}
            className={cn(itemClass, idleClass, stepClass)}
            rel="prev"
          >
            <span aria-hidden="true">←</span> Prev
          </PageLink>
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
              className="hidden h-11 min-w-7 items-center justify-center text-[15px] text-ink-muted sm:inline-flex"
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
            <PageLink
            to={to}
              key={item}
              page={item}
              aria-label={`Page ${item}`}
              // Phones: Prev, this page and Next; the summary gives the count.
              className={cn(itemClass, idleClass, 'hidden sm:inline-flex')}
            >
              {item}
            </PageLink>
          ),
        )}

        {hasNext ? (
          <PageLink
            to={to}
            page={currentPage + 1}
            className={cn(itemClass, idleClass, stepClass)}
            rel="next"
          >
            Next <span aria-hidden="true">→</span>
          </PageLink>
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
