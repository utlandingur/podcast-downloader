import { Coffee, Code, Download, Megaphone, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { GithubIcon } from '../components/ui/icons/githubIcon';
import { Button } from './ui/button';
import { CoffeeButton } from './coffeeButton';
import { Container } from '@/components/container';
import { SUPPORTER_COUNT_LABEL, supporterQuotes } from '@/lib/supporters';

const reasons = [
  {
    icon: Download,
    title: 'Bulk downloads are free',
    text: 'Whole seasons at once, with no paid tier to unlock them.',
  },
  {
    icon: Megaphone,
    title: 'No ads or tracking',
    text: 'No ad networks and no analytics scripts following you around.',
  },
  {
    icon: Code,
    title: 'Open source',
    text: 'Every line of the site is on GitHub for anyone to read or improve.',
  },
  {
    icon: Sparkles,
    title: 'Built by one person',
    text: 'Supporters cover the hosting bills and the time it takes to keep it running.',
  },
];

export function Support() {
  const [featured, ...others] = supporterQuotes;

  return (
    <section
      aria-labelledby="support-heading"
      className="w-full border-y border-amber-200 bg-amber-50/70 py-16 text-left dark:border-amber-900/50 dark:bg-amber-950/20"
    >
      <Container className="mx-auto flex max-w-6xl flex-col gap-10 md:px-6">
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-amber-800 dark:text-amber-300">
            <Coffee className="h-4 w-4" aria-hidden="true" />
            {SUPPORTER_COUNT_LABEL} supporters on Buy Me a Coffee
          </p>
          <h2
            id="support-heading"
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Listeners who bought me a coffee, in their words
          </h2>
          <p className="max-w-2xl text-muted-foreground">
            PodcastToMp3 is free and run by one person. A coffee keeps it that
            way.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <figure className="flex flex-col justify-between gap-6 rounded-3xl border border-amber-200 bg-background p-6 shadow-sm dark:border-amber-900/50 lg:row-span-2 sm:p-8">
            <blockquote className="text-lg leading-relaxed sm:text-xl">
              “{featured.text}”
            </blockquote>
            <figcaption className="flex items-center gap-3">
              <QuoteAvatar name={featured.author} />
              <span className="font-semibold">{featured.author}</span>
            </figcaption>
          </figure>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {others.map((quote) => (
              <figure
                key={quote.author}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-background p-5 dark:border-amber-900/50"
              >
                <blockquote className="text-sm leading-relaxed text-muted-foreground">
                  “{quote.text}”
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <QuoteAvatar name={quote.author} />
                  <span className="text-sm font-semibold">{quote.author}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CoffeeButton />
          <Button variant="outline" className="rounded-full" asChild>
            <Link
              href="https://github.com/utlandingur/podcast-downloader"
              target="_blank"
              rel="noreferrer"
            >
              <GithubIcon />
              View the code
            </Link>
          </Button>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold">Why it stays free</h3>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-2">
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <span className="font-semibold">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

const QuoteAvatar = ({ name }: { name: string }) => (
  <span
    aria-hidden="true"
    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-200 font-bold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100"
  >
    {name.charAt(0).toUpperCase()}
  </span>
);
