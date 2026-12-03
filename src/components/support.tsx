import { Check } from 'lucide-react';
import { CoffeeLink } from '@/components/home/coffeeLink';
import { BUY_ME_A_COFFEE_URL, supporterQuotes } from '@/lib/supporters';

const reasons = [
  {
    title: 'Bulk downloads, free',
    text: 'Save a whole season in one go. No plan to upgrade to.',
  },
  {
    title: 'No paid tier',
    text: 'Nothing is locked behind a subscription, now or later.',
  },
  {
    title: 'Open source',
    text: 'Every line of code is public on GitHub.',
  },
  {
    title: 'No ads or tracking',
    text: 'No banners and no trackers following you around.',
  },
];

export function Support() {
  const [featured, ...others] = supporterQuotes;

  return (
    <section
      id="support"
      aria-labelledby="support-heading"
      className="w-full border-b border-coffee-border bg-coffee-surface text-left"
    >
      <div className="mx-auto flex max-w-page flex-col gap-8 px-6 py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-[660px] flex-col gap-2.5">
            <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-coffee-ink">
              Funded by listeners, not ads
            </p>
            <h2
              id="support-heading"
              className="text-[clamp(30px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.025em] text-ink"
            >
              Listeners who bought me a coffee, in their words
            </h2>
            <p className="text-[17px] leading-normal text-ink-muted">
              PodcastToMp3 is free and run by one person. A coffee keeps it that
              way.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <CoffeeLink size="lg" />
            <a
              href="https://github.com/utlandingur/podcast-downloader"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-line-strong bg-surface px-[22px] py-3 text-base font-semibold text-ink no-underline hover:border-ink-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              View the code
            </a>
          </div>
        </div>

        <figure className="flex flex-col gap-[18px] rounded-ds-xl border border-coffee-border bg-surface px-6 py-7 shadow-[0_20px_40px_-28px_rgba(120,53,15,0.35)] sm:px-10 sm:py-9">
          <svg
            aria-hidden="true"
            width="36"
            height="36"
            viewBox="0 0 24 24"
            className="fill-amber-400"
          >
            <path d="M9.5 6C6.5 7.2 5 9.6 5 13v5h5v-5H7.6c.1-2.2 1-3.6 2.7-4.4L9.5 6Zm9 0c-3 1.2-4.5 3.6-4.5 7v5h5v-5h-2.4c.1-2.2 1-3.6 2.7-4.4L18.5 6Z" />
          </svg>
          <blockquote className="text-[clamp(20px,2.4vw,28px)] font-medium leading-[1.4] tracking-[-0.01em] text-ink">
            {featured.text}
          </blockquote>
          <figcaption className="flex items-center gap-3 text-[15px] text-ink">
            <QuoteAvatar name={featured.author} size="lg" />
            <strong>{featured.author}</strong>
          </figcaption>
        </figure>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {others.slice(0, 3).map((quote) => (
            <figure
              key={quote.author}
              className="flex flex-col justify-between gap-4 rounded-[18px] border border-coffee-border bg-surface p-[22px]"
            >
              <blockquote className="text-base leading-[1.55] text-ink">
                “{quote.text}”
              </blockquote>
              <figcaption className="flex items-center gap-2.5 text-sm text-ink">
                <QuoteAvatar name={quote.author} />
                <strong>{quote.author}</strong>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="flex flex-col gap-3.5">
          <h3 className="text-xl font-semibold text-ink">Why it stays free</h3>
          <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map(({ title, text }) => (
              <li
                key={title}
                className="flex items-start gap-3 rounded-[14px] border border-coffee-border bg-surface p-4"
              >
                <Check
                  aria-hidden="true"
                  strokeWidth={2.4}
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                />
                <span className="flex flex-col gap-[3px]">
                  <span className="font-semibold text-ink">{title}</span>
                  <span className="text-sm text-ink-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center self-center px-2.5 text-[15px] font-semibold text-coffee-ink underline-offset-4 hover:underline"
        >
          Read every supporter message on Buy Me a Coffee →
        </a>
      </div>
    </section>
  );
}

const QuoteAvatar = ({
  name,
  size = 'md',
}: {
  name: string;
  size?: 'md' | 'lg';
}) => (
  <span
    aria-hidden="true"
    className={
      size === 'lg'
        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coffee-border font-bold text-coffee-ink'
        : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coffee-border text-[13px] font-bold text-coffee-ink'
    }
  >
    {name.charAt(0).toUpperCase()}
  </span>
);
