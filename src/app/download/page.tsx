import type { Metadata } from 'next';
import { Check, Download, Github } from 'lucide-react';
import { GuideCallout } from '@/components/guide/guide';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Download Desktop App - PodcastToMp3',
  description:
    'Download the PodcastToMp3 desktop app for Windows and macOS with simple setup steps.',
};

const RELEASES_URL =
  'https://github.com/utlandingur/podcast-downloader/releases/latest';
const SOURCE_URL = 'https://github.com/utlandingur/podcast-downloader';

const platforms = [
  {
    name: 'macOS',
    file: '.dmg',
    steps: [
      <>
        Open the downloaded <code>.dmg</code>.
      </>,
      <>
        Drag <strong>PodcastToMp3.app</strong> into{' '}
        <strong>Applications</strong>.
      </>,
      <>
        Right-click the app and choose <strong>Open</strong> the first time.
      </>,
    ],
  },
  {
    name: 'Windows',
    file: '.exe',
    steps: [
      <>
        Run the downloaded <code>.exe</code> installer.
      </>,
      <>Complete setup and launch PodcastToMp3.</>,
      <>
        If SmartScreen appears, click <strong>More info</strong> then{' '}
        <strong>Run anyway</strong>.
      </>,
    ],
  },
];

export default function DownloadPage() {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-8 px-6 pb-24 pt-10 text-left">
      <header className="flex flex-col gap-3">
        <span className="self-start rounded-full border border-line-strong bg-surface-muted px-3 py-1 text-[13px] font-semibold uppercase tracking-wide text-ink">
          Alpha
        </span>
        <h1 className="text-[clamp(34px,4.5vw,52px)] font-bold leading-[1.08] tracking-[-0.03em]">
          Download the desktop app for faster bulk downloads
        </h1>
        <p className="max-w-[640px] text-[19px] leading-[1.55] text-ink-muted">
          Built for people downloading lots of episodes. The desktop app avoids
          browser download issues and keeps everything local on your computer.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 py-3 text-[15px] font-semibold text-on-brand no-underline hover:bg-brand-strong"
          >
            <Download aria-hidden="true" className="h-[18px] w-[18px]" />
            Latest release
          </a>
          <a
            href={SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 py-3 text-[15px] font-medium text-ink no-underline hover:bg-surface-subtle"
          >
            <Github aria-hidden="true" className="h-[18px] w-[18px]" />
            View source code
          </a>
        </div>
      </header>

      <section
        aria-labelledby="why-desktop"
        className="flex flex-col gap-3 rounded-ds-lg border border-line p-6"
      >
        <h2 id="why-desktop" className="text-[22px] font-semibold">
          Why download the desktop app?
        </h2>
        <ul className="flex flex-col gap-2 text-ink-muted">
          {[
            'Bulk downloads are faster and more reliable.',
            'No browser pop-up, tab or download blocking problems.',
            'All files are downloaded and stored locally on your computer.',
          ].map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <Check
                aria-hidden="true"
                className="mt-1 h-4 w-4 shrink-0 text-success"
                strokeWidth={2.6}
              />
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="install" className="flex flex-col gap-4">
        <h2 id="install" className="text-2xl font-semibold tracking-[-0.02em]">
          Install it
        </h2>
        <p className="text-ink-muted">
          Open the latest release and download the file for your system, then:
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {platforms.map((platform) => (
            <div
              key={platform.name}
              className="flex flex-col gap-3 rounded-[20px] border border-line p-6"
            >
              <h3 className="text-lg font-semibold">
                {platform.name}{' '}
                <span className="font-mono text-sm font-medium text-ink-muted">
                  {platform.file}
                </span>
              </h3>
              <ol className="flex flex-col gap-3">
                {platform.steps.map((step, index) => (
                  <li
                    key={index}
                    className="flex gap-3 leading-relaxed text-ink-muted [&_strong]:text-ink"
                  >
                    <span className="mt-0.5 font-mono text-sm text-brand-strong">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <GuideCallout variant="note" title="Your computer may warn you" label="Good to know">
        The app is still in alpha and not signed or notarised yet, so your OS
        may show an untrusted app warning. Follow the steps above to open it.
      </GuideCallout>
    </main>
  );
}
