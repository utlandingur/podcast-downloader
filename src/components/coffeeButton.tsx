import { Image } from '@/components/ui/image';
import Link from 'next/link';
import { BUY_ME_A_COFFEE_URL } from '@/lib/supporters';

/* eslint-disable @next/next/no-img-element */
export const CoffeeButton = () => (
  <Link
    href={BUY_ME_A_COFFEE_URL}
    aria-label="Buy me a coffee (opens Buy Me a Coffee)"
    target="_blank"
    rel="noreferrer"
  >
    <Image
      src="https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=&slug=utlandingur&button_colour=FFDD00&font_colour=000000&font_family=Poppins&outline_colour=000000&coffee_colour=ffffff"
      className="h-9"
      alt="Buy me a coffee button"
      width={235}
      height={50}
    />
  </Link>
);
