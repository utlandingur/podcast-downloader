'use client';
import Link from 'next/link';
import { Coffee, LogOut } from 'lucide-react';
import { signOut, useSession } from '@/lib/authClient';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';
import { LoginPortal } from './loginPortal';
import { LogoLink } from './logoMark';

const navLink =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] text-ink-muted no-underline hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

export const Header = () => {
  const { data: session, status } = useSession();
  const user = session?.user;
  const initial = (user?.name ?? user?.email ?? '?').trim().charAt(0).toUpperCase();

  return (
    <header className="border-b border-line bg-surface">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-6 py-3.5"
      >
        <LogoLink />
        <div className="flex flex-wrap items-center gap-1">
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
          >
            <Coffee aria-hidden="true" className="h-[18px] w-[18px] fill-coffee text-ink" />
            Support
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
                className="ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-inverse text-sm font-semibold text-on-inverse no-underline"
              >
                {initial}
              </Link>
              <button
                type="button"
                onClick={() => signOut()}
                aria-label="Sign out"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:text-ink"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <LoginPortal
              trigger={
                <button
                  type="button"
                  className="ml-2 inline-flex min-h-11 items-center rounded-full bg-inverse px-[18px] text-[15px] font-medium text-on-inverse"
                >
                  Sign in
                </button>
              }
            />
          )}
        </div>
      </nav>
    </header>
  );
};
