'use client';
import { useEffect, useState, type MouseEvent } from 'react';
import { Download } from 'lucide-react';
import { cn } from '@/lib/utils';

export type BrowserKind =
  | 'safari-mac'
  | 'ios'
  | 'ios-other'
  | 'android'
  | 'firefox'
  | 'chromium';

/** Which browser's menus to describe. Read from the user agent after load. */
export const detectBrowser = (
  ua: string,
  maxTouchPoints = 0,
): BrowserKind => {
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && maxTouchPoints > 1);
  if (iOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR\//.test(ua)) {
    return 'safari-mac';
  }
  return 'chromium';
};

type Guide = { name: string; steps: string[]; touch: boolean };

export const GUIDES: Record<BrowserKind, Guide> = {
  'safari-mac': {
    name: 'Safari on Mac',
    touch: false,
    steps: [
      'Control-click (or right-click) the episode file button.',
      'Choose “Download Linked File”.',
      'It saves to your Downloads folder.',
    ],
  },
  ios: {
    name: 'iPhone and iPad',
    touch: true,
    steps: [
      'Touch and hold the episode file button.',
      'Tap “Download Linked File”.',
      'Find it in the Files app, in Downloads.',
    ],
  },
  'ios-other': {
    name: 'Chrome or Firefox on iPhone',
    touch: true,
    steps: [
      'Open this page in Safari: tap Share, then “Open in Safari”.',
      'In Safari, touch and hold the episode file button.',
      'Tap “Download Linked File”. It goes to the Files app, in Downloads.',
    ],
  },
  android: {
    name: 'Android',
    touch: true,
    steps: [
      'Touch and hold the episode file button.',
      'Tap “Download link”.',
      'It saves to your Downloads.',
    ],
  },
  firefox: {
    name: 'Firefox',
    touch: false,
    steps: [
      'Right-click the episode file button.',
      'Choose “Save Link As…”.',
      'Pick where to save it.',
    ],
  },
  chromium: {
    name: 'Chrome or Edge',
    touch: false,
    steps: [
      'Right-click the episode file button.',
      'Choose “Save link as…”.',
      'Pick where to save it.',
    ],
  },
};

const ORDER: BrowserKind[] = [
  'safari-mac',
  'ios',
  'ios-other',
  'chromium',
  'firefox',
  'android',
];

export const useBrowserKind = () => {
  const [kind, setKind] = useState<BrowserKind | null>(null);
  useEffect(() => {
    setKind(detectBrowser(navigator.userAgent, navigator.maxTouchPoints));
  }, []);
  return kind;
};

const StepList = ({ steps }: { steps: string[] }) => (
  <ol className="m-0 flex list-none flex-col gap-2 p-0">
    {steps.map((step, index) => (
      <li key={step} className="flex gap-3 text-[15px] leading-normal text-ink">
        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-inverse text-xs font-semibold text-on-inverse"
        >
          {index + 1}
        </span>
        <span>{step}</span>
      </li>
    ))}
  </ol>
);

/** The detected browser's steps, with every other browser one tap away. */
export const SaveSteps = ({
  kind,
  highlight,
  insecure,
}: {
  kind: BrowserKind | null;
  highlight?: boolean;
  /** The file's link is plain http, which browsers may warn about. */
  insecure?: boolean;
}) => {
  const current = kind ?? 'chromium';
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-3 rounded-ds-lg border bg-surface p-4 transition-colors sm:p-5',
        highlight ? 'border-brand ring-2 ring-brand' : 'border-line',
      )}
    >
      <p className="m-0 text-sm font-semibold text-ink-muted">
        {kind ? `How to save it in ${GUIDES[current].name}` : 'How to save it'}
      </p>
      <StepList steps={GUIDES[current].steps} />
      {insecure && (
        <p className="m-0 rounded-ds-md bg-surface-muted px-3 py-2 text-sm leading-normal text-ink">
          This host uses an older, unencrypted link, so your browser may warn
          that the download isn&apos;t secure. Choose Keep (or Download anyway)
          to save it.
        </p>
      )}
      <details className="text-sm text-ink-muted">
        <summary className="cursor-pointer py-1 font-medium text-brand-strong">
          Using a different browser?
        </summary>
        <div className="mt-2 flex flex-col gap-4">
          {ORDER.filter((other) => other !== current).map((other) => (
            <div key={other} className="flex flex-col gap-2">
              <p className="m-0 font-semibold text-ink">{GUIDES[other].name}</p>
              <StepList steps={GUIDES[other].steps} />
            </div>
          ))}
        </div>
      </details>
    </div>
  );
};

/**
 * The link to save. A plain click would only play the file, so it points at
 * the steps instead; the browser's link menu (right-click / touch and hold)
 * still works on it.
 */
export const SaveLink = ({
  url,
  label = 'Episode file',
  ariaLabel,
  onPlainClick,
  className,
}: {
  url: string;
  label?: string;
  /** Needed in lists: say which episode (start with the visible label). */
  ariaLabel?: string;
  onPlainClick: () => void;
  className?: string;
}) => (
  <a
    href={url}
    download
    aria-label={ariaLabel}
    rel="noreferrer"
    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      onPlainClick();
    }}
    className={cn(
      'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-inverse px-6 text-[15px] font-semibold text-on-inverse no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
      className,
    )}
  >
    <Download aria-hidden="true" className="h-4 w-4" />
    {label}
  </a>
);
