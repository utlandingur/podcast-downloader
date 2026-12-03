export const BUY_ME_A_COFFEE_URL = 'https://www.buymeacoffee.com/utlandingur';

// From buymeacoffee.com/utlandingur on 3 Dec 2026 (487 supporters).
// Round down when updating so the claim is never ahead of the real number.
export const SUPPORTER_COUNT_LABEL = '480+';

export type SupporterQuote = {
  text: string;
  author: string;
};

// Real Buy Me a Coffee messages, verbatim. Never write or edit a quote.
export const supporterQuotes: SupporterQuote[] = [
  {
    text: "Thanks for creating and sharing this. It's really helpful and means that I can download history podcast episodes for my elderly father to listen to in the car via USB stick (he is beyond using bluetooth devices and/or podcasts on his phone :)",
    author: 'Em',
  },
  {
    text: 'Thanks so much for this. I was looking for a simple way to look up my shows and download episodes as files that I can put onto an old iPhone that I use purely for offline music and podcasts. This is great!',
    author: 'Tom Prior',
  },
  {
    text: 'Thank you so much! after scouring the internet, you solved my problem in less than a minute!',
    author: 'K. V',
  },
  {
    text: "Thank you so much for this tool! I hope it'll be around for years to come.",
    author: 'OhLordyA',
  },
  {
    text: 'Great app, thanks so much',
    author: 'Julian Joyce',
  },
  {
    text: 'Best wishes and thanks from Iceland:)',
    author: 'Hjördís',
  },
];
