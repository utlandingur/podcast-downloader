import Link from 'next/link';

// Only guides that exist on the site. Add a card here when a new one ships.
const guides = [
  {
    href: '/blog/shokz-openswim',
    title: 'Put podcasts on Shokz OpenSwim headphones',
    note: 'Step-by-step guide',
  },
  {
    href: '/how-it-works',
    title: 'Search for a podcast and download it as MP3',
    note: 'How it works, with FAQs',
  },
];

export function Guides() {
  return (
    <section
      id="guides"
      aria-labelledby="guides-heading"
      className="mx-auto w-full max-w-page px-6 pb-6 pt-8 text-left"
    >
      <h2
        id="guides-heading"
        className="mb-6 text-[28px] font-bold tracking-[-0.02em] text-ink"
      >
        Guides
      </h2>
      <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
        {guides.map((guide) => (
          <li key={guide.href}>
            <Link
              href={guide.href}
              className="flex h-full flex-col gap-1.5 rounded-ds-lg border border-line p-[22px] text-ink no-underline hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span className="font-semibold">{guide.title}</span>
              <span className="text-sm text-ink-muted">{guide.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
