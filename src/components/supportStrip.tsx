'use client';
import { useEffect, useState } from 'react';
import { CoffeeLink } from './home/coffeeLink';
import { supporterQuotes } from '@/lib/supporters';
import { cn } from '@/lib/utils';

type Props = { className?: string };

/**
 * Slim support band for the foot of the podcast page: one real supporter
 * quote, the ask, and the Buy Me a Coffee button. Picks a quote after mount so
 * the server and client render the same first frame.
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
        'w-full border-t border-coffee-border bg-coffee-surface text-left',
        className,
      )}
    >
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-5 px-6 py-[22px]">
        <figure className="flex flex-[1_1_520px] flex-col gap-1">
          <blockquote className="text-[15px] leading-normal text-ink">
            “{quote.text}”
          </blockquote>
          <figcaption className="text-[13px] text-coffee-ink">
            <strong>{quote.author}</strong> · bought a coffee
          </figcaption>
        </figure>
        <p className="flex-[1_1_260px] text-sm leading-normal text-coffee-ink">
          PodcastToMp3 is free and run by one person. A coffee keeps it that
          way.
        </p>
        <CoffeeLink />
      </div>
    </aside>
  );
};
