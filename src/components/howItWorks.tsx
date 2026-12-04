const steps = [
  {
    title: 'Search, or paste a link',
    text: 'Type the show’s name, or paste its Apple Podcasts, Spotify or RSS link. Spotify links work when the show is also published outside Spotify.',
  },
  {
    title: 'Choose your episodes',
    text: 'Every episode shows its date and length. Preview one in the browser, then tick one, a handful, or a whole season.',
  },
  {
    title: 'Keep the file',
    text: 'You get the publisher’s original file, usually an MP3, ready for your phone, a car USB stick, an MP3 player or Shokz headphones.',
  },
];

export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-heading"
      className="w-full border-y border-line bg-surface-subtle"
    >
      <div className="mx-auto max-w-page px-6 py-16 sm:py-20">
        <h2
          id="how-heading"
          className="mb-2 text-center text-[28px] font-bold tracking-[-0.02em] text-ink sm:text-4xl"
        >
          How PodcastToMp3 works
        </h2>
        <p className="mb-11 text-center text-[17px] text-ink-muted">
          Audio comes straight from the publisher&apos;s own feed. We never host
          or keep a copy.
        </p>
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-2.5 rounded-ds-lg border border-line bg-surface p-7 text-left"
            >
              <span className="font-mono text-sm text-brand-strong">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="text-xl font-semibold text-ink">{step.title}</h3>
              <p className="leading-[1.55] text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
