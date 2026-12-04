import { Check } from 'lucide-react';

const points = [
  {
    title: 'Bulk downloads included',
    text: 'Save a whole season in one go. No plan to upgrade to.',
  },
  {
    title: 'No paid tier',
    text: 'Nothing is locked behind a subscription, now or later.',
  },
  {
    title: 'No ads or tracking',
    text: 'No banners and no trackers following you around.',
  },
  {
    title: 'Open source',
    text: 'Every line of code is public on GitHub.',
  },
];

/** "Everything is free": what visitors get, on a dark band of its own. */
export function FreeBand() {
  return (
    <section
      aria-labelledby="free-heading"
      className="w-full bg-inverse text-left text-on-inverse"
    >
      <div className="mx-auto flex max-w-page flex-col gap-8 px-6 py-14 sm:py-16">
        <div className="flex max-w-[620px] flex-col gap-2.5">
          <h2
            id="free-heading"
            className="text-[clamp(28px,3.6vw,36px)] font-bold leading-[1.1] tracking-[-0.02em]"
          >
            Everything is free
          </h2>
          <p className="text-[17px] leading-normal text-ink-on-dark-muted">
            No account needed and nothing to pay for, now or later.
          </p>
        </div>
        <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {points.map(({ title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <Check
                aria-hidden="true"
                strokeWidth={2.4}
                className="mt-0.5 h-5 w-5 shrink-0 text-success-solid"
              />
              <span className="flex flex-col gap-1">
                <span className="font-semibold">{title}</span>
                <span className="text-sm leading-relaxed text-ink-on-dark-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
