import Link from "next/link";
import { Suspense } from "react";

import { PodcastSearchBar } from "@/components/podcastSearchBar";
import {
  GuideCallout,
  GuideLayout,
  GuideSection,
  GuideStep,
  GuideSteps,
} from "@/components/guide/guide";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How it Works - PodcastToMp3",
  description:
    "Learn how to easily convert and download podcasts into MP3 format with PodcastToMp3, including Spotify podcast favorites. Step-by-step guide for downloading your favorite episodes.",
  keywords: [
    "how it works podcast downloader",
    "download podcasts as mp3",
    "how to download podcasts",
    "podcast to mp3 guide",
    "podcast download tutorial",
    "spotify podcasts",
    "download spotify podcasts",
    "spotify podcast downloader",
    "spotify podcast to mp3",
    "apple podcast downloader",
    "download podcast mp3",
  ],
  openGraph: {
    title: "How it Works - PodcastToMp3",
    description:
      "Step-by-step guide on how to convert and download podcasts as MP3 files, including Spotify podcast favorites.",
    url: "https://podcasttomp3.com/how-it-works",
    images: [
      {
        url: "https://podcasttomp3.com/assets/screenshot.png", // Replace with an image specific to the "How it Works" page
        width: 1200,
        height: 630,
        alt: "How it Works - PodcastToMp3", // Descriptive alt text
      },
    ],
    siteName: "PodcastToMp3",
  },
  twitter: {
    card: "summary", // Use a larger image for Twitter sharing
    title: "How it Works - PodcastToMp3",
    description:
      "Step-by-step guide on how to convert and download podcasts as MP3 files, including Spotify podcast favorites.",
    images: ["https://podcasttomp3.com/assets/screenshot.png"], // Twitter card image
  },
};

export default async function HowItWorksPage() {
  return (
    <GuideLayout
      href="/how-it-works"
      tag="Guide · 2 min read"
      title="How to download a podcast as an MP3"
      lede={
        <p>
          Search for your favourite podcast, select an episode, and download it
          directly as an MP3 file. It&apos;s free, needs no sign-up, and works
          with most devices and MP3 players.
        </p>
      }
    >
      <GuideSteps>
        <GuideStep number={1} title="Search for a podcast">
          <p>
            Type the show&apos;s name below, or paste its Apple Podcasts or
            Spotify link.
          </p>
          <Suspense fallback={<div className="h-12" />}>
            <div className="max-w-[520px]">
              <PodcastSearchBar showButton />
            </div>
          </Suspense>
        </GuideStep>
        <GuideStep number={2} title="Pick your episodes and download">
          <p>
            Open the show and tap <strong>Download</strong> next to an
            episode, or tick several and download them together. Files come
            straight from the original podcast source.
          </p>
        </GuideStep>
        <GuideStep number={3} title="If an episode opens in a new tab">
          <p>
            Some publishers don&apos;t let pages save files directly, so the
            episode opens in a new browser tab instead. Click the ellipsis
            menu in the player there and hit <strong>Download</strong> to
            save the file.
          </p>
        </GuideStep>
      </GuideSteps>

      <GuideCallout
        variant="note"
        title="Moving files to an MP3 player or Shokz headphones?"
      >
        Download them to your computer first, then copy them across. See{" "}
        <Link href="/blog/shokz-openswim" className="text-brand-strong">
          Put podcasts on Shokz OpenSwim headphones
        </Link>
        .
      </GuideCallout>

      <GuideSection id="faq" title="FAQs">
        <dl className="flex flex-col divide-y divide-line rounded-ds-lg border border-line">
          {faqs.map((faq) => (
            <div key={faq.q} className="flex flex-col gap-1.5 p-5">
              <dt className="font-semibold text-ink">{faq.q}</dt>
              <dd>{faq.a}</dd>
            </div>
          ))}
        </dl>
      </GuideSection>

      <GuideSection id="benefits" title="Why use PodcastToMp3?">
        <ul className="flex flex-col gap-2.5">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
              />
              {benefit}
            </li>
          ))}
        </ul>
      </GuideSection>
    </GuideLayout>
  );
}

const faqs = [
  {
    q: "How do I download a podcast as an MP3?",
    a: "Search for your favourite podcast in the search bar above, select an episode, and download it directly as an MP3 file. It works with most devices.",
  },
  {
    q: "What happens if there is an error while downloading?",
    a: "If there is an issue, the episode will open in a new browser tab. Just click the ellipsis menu in the player and hit “Download” to save the file.",
  },
  {
    q: "Is PodcastToMp3.com free?",
    a: "Yes, it’s completely free to use. No hidden fees or subscriptions required.",
  },
  {
    q: "Do you host podcast files on your servers?",
    a: "No, we don’t host or serve any files. Downloads come directly from the original podcast source.",
  },
];

const benefits = [
  "Fast and easy-to-use platform for downloading podcasts.",
  "Download podcasts to your waterproof headphones for swimming or exercise.",
  "Enjoy episodes offline during long flights, road trips, commuting or workouts.",
  "Direct downloads from the original podcast source ensure security and reliability.",
  "Compatible with all devices and MP3 players, including older ones.",
  "No need to sign up or install any software.",
];
