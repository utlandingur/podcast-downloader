import Link from 'next/link';
import type { ReactNode } from 'react';
import { Coffee, Info, Lightbulb } from 'lucide-react';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';
import { cn } from '@/lib/utils';

/** Every real guide on the site. Add one here when a new guide ships. */
export const GUIDES = [
  {
    href: '/how-it-works',
    title: 'How to download a podcast as an MP3',
    readTime: '2 min read',
  },
  {
    href: '/blog/shokz-openswim',
    title: 'Put podcasts on Shokz OpenSwim headphones',
    readTime: '4 min read',
  },
] as const;

type GuideLayoutProps = {
  /** Path of this guide, so it's left out of "Related guides". */
  href: string;
  /** Last breadcrumb item. Omit on the guides landing page. */
  crumb?: string;
  tag: string;
  title: string;
  lede: ReactNode;
  children: ReactNode;
};

export const GuideLayout = ({
  href,
  crumb,
  tag,
  title,
  lede,
  children,
}: GuideLayoutProps) => {
  const related = GUIDES.filter((guide) => guide.href !== href);

  return (
    <main className="mx-auto flex w-full max-w-page flex-wrap items-start gap-14 px-6 pb-24 pt-8 text-left">
      <article className="flex min-w-0 flex-[999_1_620px] flex-col gap-7">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="text-brand-strong">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            {crumb ? (
              <>
                <li>
                  <Link href="/how-it-works" className="text-brand-strong">
                    Guides
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{crumb}</li>
              </>
            ) : (
              <li aria-current="page">Guides</li>
            )}
          </ol>
        </nav>

        <header className="flex flex-col gap-3">
          <span className="self-start rounded-full border border-brand-tint-border bg-brand-tint px-3 py-1 text-[13px] font-semibold text-brand-strong">
            {tag}
          </span>
          <h1 className="text-[clamp(34px,4.5vw,52px)] font-bold leading-[1.08] tracking-[-0.03em]">
            {title}
          </h1>
          <div className="max-w-[640px] text-[19px] leading-[1.55] text-ink-muted">
            {lede}
          </div>
        </header>

        {children}

        <GuideCoffee />
      </article>

      <aside
        aria-labelledby="related-guides"
        className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5"
      >
        <h2 id="related-guides" className="text-[17px] font-semibold">
          Related guides
        </h2>
        {related.map((guide) => (
          <Link
            key={guide.href}
            href={guide.href}
            className="flex flex-col gap-1 rounded-ds-lg border border-line p-[18px] text-ink no-underline hover:border-line-strong hover:bg-surface-subtle"
          >
            <span className="font-semibold">{guide.title}</span>
            <span className="text-sm text-ink-muted">{guide.readTime}</span>
          </Link>
        ))}
        <Link
          href="/download"
          className="flex flex-col gap-1 rounded-ds-lg border border-line p-[18px] text-ink no-underline hover:border-line-strong hover:bg-surface-subtle"
        >
          <span className="font-semibold">Get the desktop app</span>
          <span className="text-sm text-ink-muted">
            For big batches on Windows and macOS
          </span>
        </Link>
        <Link
          href="/"
          className="mt-1.5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-[18px] py-3.5 font-semibold text-on-brand no-underline hover:bg-brand-strong"
        >
          Find a podcast to save
        </Link>
      </aside>
    </main>
  );
};

type GuideStepsProps = { children: ReactNode };

export const GuideSteps = ({ children }: GuideStepsProps) => (
  <ol className="flex flex-col gap-[22px]">{children}</ol>
);

type GuideStepProps = {
  number: number;
  title: string;
  children: ReactNode;
  /** Optional decorative illustration shown beside the text on wide screens. */
  aside?: ReactNode;
};

export const GuideStep = ({ number, title, children, aside }: GuideStepProps) => (
  <li className="flex flex-wrap items-center gap-7 rounded-[20px] border border-line p-6">
    <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2">
      <span className="font-mono text-sm text-brand-strong">
        Step {String(number).padStart(2, '0')}
      </span>
      <h2 className="text-[22px] font-semibold leading-snug">{title}</h2>
      <div className="flex flex-col gap-3 leading-relaxed text-ink-muted [&_strong]:text-ink">
        {children}
      </div>
    </div>
    {aside}
  </li>
);

type GuideCalloutProps = {
  variant?: 'tip' | 'note';
  title: string;
  children: ReactNode;
  label?: string;
};

export const GuideCallout = ({
  variant = 'tip',
  title,
  children,
  label,
}: GuideCalloutProps) => {
  const Icon = variant === 'tip' ? Lightbulb : Info;
  return (
    <aside
      aria-label={label ?? (variant === 'tip' ? 'Tip' : 'Good to know')}
      className={cn(
        'flex gap-3.5 rounded-ds-lg border px-5 py-[18px]',
        variant === 'tip'
          ? 'border-brand-tint-border bg-brand-tint'
          : 'border-line bg-surface-subtle',
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          variant === 'tip' ? 'text-brand-strong' : 'text-ink-muted',
        )}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <strong>{title}</strong>
        <div className="leading-[1.55] text-ink-muted">{children}</div>
      </div>
    </aside>
  );
};

/** A plain prose section inside a guide, for content that isn't a step. */
export const GuideSection = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) => (
  <section aria-labelledby={id} className="flex flex-col gap-4">
    <h2 id={id} className="text-2xl font-semibold tracking-[-0.02em]">
      {title}
    </h2>
    <div className="flex flex-col gap-3 leading-relaxed text-ink-muted [&_strong]:text-ink">
      {children}
    </div>
  </section>
);

export const GuideCoffee = () => (
  <section
    aria-labelledby="guide-coffee"
    className="flex flex-wrap items-center justify-between gap-[18px] rounded-[20px] border border-coffee-border bg-coffee-surface p-6"
  >
    <div className="flex max-w-[460px] flex-col gap-1">
      <h2 id="guide-coffee" className="text-xl font-semibold">
        Did this help?
      </h2>
      <p className="leading-normal text-coffee-ink">
        PodcastToMp3 is free and run by one person. A coffee keeps it that
        way.
      </p>
    </div>
    <a
      href={BUY_ME_A_COFFEE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2.5 rounded-full border-[1.5px] border-on-coffee bg-coffee px-[22px] py-3.5 font-bold text-on-coffee no-underline"
    >
      <Coffee aria-hidden="true" className="h-5 w-5" />
      Buy me a coffee
    </a>
  </section>
);
