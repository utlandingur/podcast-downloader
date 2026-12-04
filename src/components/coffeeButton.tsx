import Link from 'next/link';
import { Coffee } from 'lucide-react';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';
import { cn } from '@/lib/utils';

type Props = { className?: string };

/** The one yellow button: Buy Me a Coffee, always dark text and outline. */
export const CoffeeButton = ({ className }: Props) => (
  <Link
    href={BUY_ME_A_COFFEE_URL}
    aria-label="Buy me a coffee (opens Buy Me a Coffee)"
    target="_blank"
    rel="noreferrer"
    className={cn(
      'inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-on-coffee bg-coffee px-[18px] text-[15px] font-semibold text-on-coffee transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
      className,
    )}
  >
    <Coffee className="h-[18px] w-[18px]" aria-hidden="true" />
    Buy me a coffee
  </Link>
);
