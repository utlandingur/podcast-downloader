'use client';
import { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';
import { CoffeeButton } from './coffeeButton';
import { supporterQuotes } from '@/lib/supporters';
import { cn } from '@/lib/utils';

type Props = { className?: string };

/**
 * Slim support ask for the foot of the podcast page: one real supporter quote,
 * the ask, and the Buy Me a Coffee button. Picks a quote after mount so the
 * server and client render the same first frame.
 */
export const SupportStrip = ({ className }: Props) => {
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    setQuoteIndex(Math.floor(Math.random() * supporterQuotes.length));
  }, []);

  const quote = supporterQuotes[quoteIndex];

  return (
    <aside
      aria-label="Support PodcastToMp3"
      className={cn(
        'w-full rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100 sm:p-6',
        className,
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <figure className="flex flex-col gap-2 sm:max-w-[60%]">
          <blockquote className="text-sm leading-relaxed">
            “{quote.text}”
          </blockquote>
          <figcaption className="text-xs font-semibold">
            {quote.author}, on Buy Me a Coffee
          </figcaption>
        </figure>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
            PodcastToMp3 is free and run by one person. A coffee keeps it that
            way.
          </p>
          <CoffeeButton />
        </div>
      </div>
    </aside>
  );
};
