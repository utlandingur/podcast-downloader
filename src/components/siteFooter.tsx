import Link from 'next/link';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';

const GITHUB_URL = 'https://github.com/utlandingur/podcast-downloader';

export const SiteFooter = () => (
  <footer className="border-t border-line bg-surface">
    <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm text-ink-muted">
      <span>Audio belongs to its publishers. Download for personal listening.</span>
      <span className="flex gap-4">
        <a href={BUY_ME_A_COFFEE_URL} target="_blank" rel="noopener noreferrer" className="text-ink-muted hover:text-ink">
          Support
        </a>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="text-ink-muted hover:text-ink">
          GitHub
        </a>
        <Link href="/how-it-works" className="text-ink-muted hover:text-ink">
          How it works
        </Link>
      </span>
    </div>
  </footer>
);
