'use client';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { signIn } from '@/lib/authClient';

import { GoogleIcon } from './ui/icons/googleIcon';

type Props = {
  trigger: React.ReactNode;
};

const benefits = [
  {
    title: 'Subscriptions on every device',
    body: 'The shows you subscribe to follow you from phone to laptop.',
  },
  {
    title: 'Download history, synced',
    body: "See what you've saved, whichever device you saved it on.",
  },
  {
    title: 'See new episodes since your last visit',
    body: 'Your library marks every show you subscribe to that has something new.',
  },
  {
    title: "Skip what you've already downloaded",
    body: "Episodes you've saved are marked, and you can hide them.",
  },
];

export const LoginPortal = ({ trigger }: Props) => {
  const [open, setOpen] = useState(false);

  const handleSignIn = async () => {
    try {
      await signIn('google');
    } catch (error) {
      console.error('error', error);
    } finally {
      setOpen(false);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/55 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-ds-xl bg-surface p-7 text-ink shadow-float duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <DialogPrimitive.Title className="text-[26px] font-bold leading-[1.15] tracking-[-0.02em]">
                Sign in to sync your library
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-[15px] leading-normal text-ink-muted">
                Optional. Everything still works without an account.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink hover:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              <X aria-hidden="true" className="h-[18px] w-[18px]" />
            </DialogPrimitive.Close>
          </div>

          <ul className="flex flex-col gap-3">
            {benefits.map((benefit) => (
              <li key={benefit.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-strong"
                >
                  <Check className="h-4 w-4" strokeWidth={2.4} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">
                    {benefit.title}
                  </span>
                  <span className="text-sm text-ink-muted">{benefit.body}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={handleSignIn}
              className="flex h-[52px] items-center justify-center gap-3 rounded-full border-[1.5px] border-line-strong bg-surface text-base font-semibold text-ink hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <GoogleIcon size={28} />
              Continue with Google
            </button>
            <DialogPrimitive.Close className="h-11 rounded-full text-[15px] text-ink-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
              Not now
            </DialogPrimitive.Close>
          </div>

          <p className="text-center text-[13px] leading-normal text-ink-subtle">
            We only store your email, your subscriptions and which episodes
            you&apos;ve downloaded. No ads, and never shared.
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
