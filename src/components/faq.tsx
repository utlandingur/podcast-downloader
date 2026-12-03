import { FaqAccordion } from '@/components/home/faqAccordion';

export const faqItems = [
  {
    question: 'Is PodcastToMp3.com free?',
    answer:
      'Yes, our service is completely free to use! No hidden fees or subscriptions required.',
  },
  {
    question: 'How do I download a podcast?',
    answer:
      'Simply search for your favorite podcast in the search bar above, select an episode, and click the "Download" button. The file will be saved directly to your device.',
  },
  {
    question: 'Do I need to create an account?',
    answer:
      'No, you don’t need an account to use our service. Just search, download, and enjoy.',
  },
  {
    question: 'How do I download a podcast to my device?',
    answer:
      'For Android, iPhone, or other devices: search for the episode, click "Download", and the file will be saved to your device. You can then transfer it to other devices like Shokz headphones or Yoto Player.',
  },
  {
    question: 'Do I need to install any software?',
    answer:
      'No. Everything works in your browser. There is also an optional desktop app that makes big bulk downloads faster and more reliable.',
  },
  {
    question: 'Can I download Spotify podcasts?',
    answer:
      'Yes, if the show is also published outside Spotify, which most are. Search for it by name or paste its Spotify link, and download episodes as MP3 files. Spotify-only shows (Spotify Originals and exclusives) have no public feed, so they can\'t be downloaded.',
  },
  {
    question: 'Can I download Apple Podcasts to MP3?',
    answer:
      'Yes. Search for any public show and download episodes directly as MP3 files.',
  },
  {
    question: 'What is the maximum file size I can download?',
    answer: 'There is no limit, but larger files may take longer to download.',
  },
  {
    question: 'What formats do you support?',
    answer:
      "You get the publisher's original file with no re-encoding, so there's no loss in quality. That's almost always MP3, which plays on nearly every device and media player.",
  },
  {
    question: 'Do you host podcast files on your servers?',
    answer:
      "No, we don't host files. Downloads are provided directly from the original podcast source for security and reliability.",
  },
];

export function FAQ() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-[820px] px-6 pb-24 pt-16 text-left"
    >
      <h2
        id="faq-heading"
        className="mb-6 text-[28px] font-bold tracking-[-0.02em] text-ink"
      >
        Frequently asked questions
      </h2>
      <FaqAccordion items={faqItems} />
    </section>
  );
}
