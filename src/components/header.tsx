'use client';
import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PodcastSearchBar } from './podcastSearchBar';
import { Coffee, LogOut, Search, X } from 'lucide-react';
import { signOut, useSession } from '@/lib/authClient';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';
import { LoginPortal } from './loginPortal';
import { LogoLink } from './logoMark';

const navLink =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] text-ink-muted no-underline hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

const HeaderSearch = ({ q }: { q: string }) => (
  <PodcastSearchBar
    key={q}
    size="md"
    showButton={false}
    placeholder="Search or paste a link"
    initialValue={q}
  />
);

// On /search the box shows the current query.
const HeaderSearchWithQuery = () => {
  const params = useSearchParams();
  const pathname = usePathname();
  return <HeaderSearch q={pathname === '/search' ? (params?.get('q') ?? '') : ''} />;
};

export const Header = () => {
  const { data: session, status } = useSession();
  const pathname = usePathname() ?? '/';
  const isHome = pathname === '/';
  // On phones the podcast page's dark show header has its own top bar.
  const isPodcast = pathname.startsWith('/podcasts');
  const user = session?.user;
  // Below md the search box doesn't fit in the bar: an icon opens it below.
  const [searchOpen, setSearchOpen] = useState(false);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  // /search has its own box on phones.
  const showSearchToggle = !isHome && pathname !== '/search';
  useEffect(() => setSearchOpen(false), [pathname]);
  const initial = (user?.name ?? user?.email ?? '?').trim().charAt(0).toUpperCase();

  return (
    <header className={cn('border-b border-line bg-surface', isPodcast && 'hidden sm:block')}>
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-4">
          <LogoLink />
          {!isHome && (
            <div className="hidden w-[420px] md:block">
              <Suspense fallback={<HeaderSearch q="" />}>
                <HeaderSearchWithQuery />
              </Suspense>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          {showSearchToggle && (
            <button
              type="button"
              aria-label={searchOpen ? 'Close search' : 'Search podcasts'}
              ref={searchToggleRef}
              aria-expanded={searchOpen}
              aria-controls="header-search"
              onClick={() => setSearchOpen((open) => !open)}
              className={`${navLink} md:hidden`}
            >
              {searchOpen ? (
                <X aria-hidden="true" className="h-[18px] w-[18px]" />
              ) : (
                <Search aria-hidden="true" className="h-[18px] w-[18px]" />
              )}
            </button>
          )}
          <Link href="/how-it-works" className={`${navLink} hidden sm:inline-flex`}>
            Guides
          </Link>
          <Link href="/download" className={`${navLink} hidden sm:inline-flex`}>
            Desktop app
          </Link>
          <a
            href={BUY_ME_A_COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={navLink}
            aria-label="Support PodcastToMp3 with a coffee"
          >
            <Coffee aria-hidden="true" className="h-[18px] w-[18px] fill-coffee text-ink" />
            <span className="hidden sm:inline">Support</span>
          </a>
          {status === 'loading' ? (
            <span className="ml-2 h-9 w-9" aria-hidden="true" />
          ) : user ? (
            <>
              <Link
                href="/profile"
                className={`${navLink} hidden sm:inline-flex`}
              >
                Library
              </Link>
              <Link
                href="/profile"
                aria-label="Your library (signed in)"
                title="Signed in · synced across devices"
                className="ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-inverse text-sm font-semibold text-on-inverse no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {initial}
              </Link>
              <button
                type="button"
                onClick={() => signOut()}
                aria-label="Sign out"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          ) : (
            <LoginPortal
              trigger={
                <button
                  type="button"
                  className={cn(
                    'ml-2 inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-[18px] text-[15px]',
                    isHome
                      ? 'bg-inverse font-medium text-on-inverse'
                      : 'border border-line-strong bg-surface font-semibold text-ink hover:bg-surface-subtle',
                  )}
                >
                  Sign in
                </button>
              }
            />
          )}
        </div>
      </nav>
      {showSearchToggle && searchOpen && (
        <div
          id="header-search"
          className="mx-auto max-w-page px-4 pb-3 sm:px-6 md:hidden"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setSearchOpen(false);
              searchToggleRef.current?.focus();
            }
          }}
        >
          <PodcastSearchBar
            autoFocus
            width="w-full"
            size="md"
            showButton={false}
            placeholder="Search or paste a link"
          />
        </div>
      )}
    </header>
  );
};
