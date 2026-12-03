const devices = [
  {
    title: 'Phones and computers',
    text: 'Plays in any music or podcast app, or straight from Files and Finder.',
  },
  {
    title: 'Car stereos and USB sticks',
    text: 'Copy a folder of episodes and play them on the road, no Bluetooth needed.',
  },
  {
    title: 'MP3 players and Shokz',
    text: 'Old iPods, Yoto players and swim headphones like Shokz OpenSwim.',
  },
];

export function FormatSection() {
  return (
    <section
      aria-labelledby="format-heading"
      className="mx-auto w-full max-w-page px-6 py-16 text-left sm:py-20"
    >
      <div className="flex flex-wrap items-start gap-10">
        <div className="flex flex-[1_1_360px] flex-col gap-3">
          <h2
            id="format-heading"
            className="text-[28px] font-bold tracking-[-0.02em] text-ink sm:text-4xl"
          >
            Which format will I get?
          </h2>
          <p className="text-[17px] leading-relaxed text-ink-muted">
            The file the show itself released. Nearly every podcast publishes
            MP3, so that&apos;s almost always what you&apos;ll save. We
            don&apos;t re-encode anything, so the quality is exactly what the
            publisher intended.
          </p>
          <p className="text-[15px] leading-relaxed text-ink-subtle">
            If a show publishes a different format, such as M4A, the episode is
            labelled before you download.
          </p>
        </div>
        <ul className="grid flex-[1_1_480px] gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {devices.map((device) => (
            <li
              key={device.title}
              className="flex flex-col gap-1.5 rounded-ds-lg border border-line p-5"
            >
              <strong className="text-ink">{device.title}</strong>
              <span className="text-sm leading-normal text-ink-muted">
                {device.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
