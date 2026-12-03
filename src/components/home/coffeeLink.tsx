import { Coffee } from 'lucide-react';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';
import { cn } from '@/lib/utils';

type Props = { size?: 'md' | 'lg'; className?: string };

/** The yellow Buy Me a Coffee pill. Coffee yellow means "support" and nothing else. */
export const CoffeeLink = ({ size = 'md', className }: Props) => (
  <a
    href={BUY_ME_A_COFFEE_URL}
    target="_blank"
    rel="noopener noreferrer"
    className={cn(
      'inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-on-coffee bg-coffee text-on-coffee no-underline hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
      size === 'lg'
        ? 'gap-2.5 px-6 py-3 text-base font-bold'
        : 'px-[18px] py-2 text-[15px] font-semibold',
      className,
    )}
  >
    <Coffee
      aria-hidden="true"
      className={size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]'}
    />
    Buy me a coffee
  </a>
);
