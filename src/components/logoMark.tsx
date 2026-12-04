import Link from 'next/link';

/** Blue rounded square with a download arrow, then the wordmark. */
export const LogoLink = () => (
  <Link
    href="/"
    className="flex items-center gap-2.5 text-lg font-bold text-ink no-underline"
  >
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-8 items-center justify-center rounded-ds-sm bg-brand"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--ds-on-brand)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
    </span>
    PodcastToMp3
  </Link>
);
