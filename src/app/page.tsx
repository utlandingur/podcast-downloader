import type { Metadata } from 'next';
import { HowItWorks } from '@/components/howItWorks';
import { RecentlyOpened } from '@/components/recentlyOpened';
import { TrendingPodcasts } from '@/components/trendingPodcasts';
import { Support } from '@/components/support';
import { FAQ } from '@/components/faq';
import { Hero } from '@/components/hero/hero';
import { FormatSection } from '@/components/home/formatSection';
import { Guides } from '@/components/home/guides';
import { FreeBand } from '@/components/home/freeBand';

export const dynamic = 'force-static';
// Trending podcasts refresh hourly.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'PodcastToMp3 - Download Podcasts as MP3',
  description:
    'Easily convert and download podcasts into MP3 format for offline listening. Find Spotify podcasts and more, then take your favorite shows anywhere.',
  keywords: [
    'podcast downloader',
    'download podcasts',
    'mp3 podcasts',
    'offline podcasts',
    'free podcast download',
    'download podcast episodes',
    'podcast to mp3',
    'apple podcast downloader',
    'spotify podcast to mp3',
    'download podcast mp3',
    'spotify podcasts',
    'spotify podcast downloader',
    'download spotify podcasts',
    'spotify to mp3',
  ],
  openGraph: {
    title: 'PodcastToMp3 - Download Podcasts as MP3',
    description:
      'Convert and download your favorite podcasts, including Spotify podcasts, as MP3 files. Perfect for offline listening!',
    url: 'https://podcasttomp3.com',
    images: [
      {
        url: 'https://podcasttomp3.com/assets/screenshot.png',
        width: 1200,
        height: 630,
        alt: 'PodcastToMp3 website preview',
      },
    ],
    siteName: 'PodcastToMp3',
  },
  twitter: {
    card: 'summary',
    title: 'PodcastToMp3 - Download Podcasts as MP3',
    description:
      'Easily convert and download podcasts into MP3 format for offline listening. Find Spotify podcasts and take your favorite shows wherever you go!',
    images: ['https://podcasttomp3.com/assets/screenshot.png'],
  },
};

export default async function Home() {
  return (
    <main className="flex w-full flex-col bg-surface text-ink">
      <Hero />
      <RecentlyOpened />
      <TrendingPodcasts />
      <HowItWorks />
      <FreeBand />
      <Support />
      <FormatSection />
      <Guides />
      <FAQ />
    </main>
  );
}
