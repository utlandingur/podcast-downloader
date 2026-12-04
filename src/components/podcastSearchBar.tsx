'use client';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { SearchBar } from '@/components/searchBar';
import type { SearchResult } from '@/components/searchBar';
import {
  resolvePodcastLinkApi,
  searchPodcastsV1,
  searchPodcastsV2,
} from '@/lib/api/podcasts';
import { describeLink, isResolvableLink, parseLink } from '@/lib/podcastLinks';
import { cn } from '@/lib/utils';
import type { PodcastV2 } from '@/types/podcasts';

type Props = {
  autoFocus?: boolean;
  showButton?: boolean;
  size?: 'lg' | 'md';
  placeholder?: string;
  width?: string;
  inputClassName?: string;
  buttonClassName?: string;
  initialValue?: string;
};

const podcastHref = (id: number | string) =>
  `/podcasts/v2/${encodeURIComponent(String(id))}`;

const searchHref = (term: string) =>
  `/search?${new URLSearchParams({ q: term }).toString()}`;

const episodeCountLabel = (count?: number) =>
  count ? `${count} ${count === 1 ? 'episode' : 'episodes'}` : undefined;

/** Button label for what the box holds: a plain search, or a link to open. */
const submitLabelFor = (term: string) => {
  const link = parseLink(term);
  if (!link || !isResolvableLink(link)) return 'Search';
  if (link.kind === 'rss' && /rss|feed|\.xml(\?|$)/i.test(link.url)) {
    return 'Open feed';
  }
  if (link.kind === 'rss') return 'Open link';
  return 'Open show';
};

export const PodcastSearchBar = ({
  autoFocus,
  showButton,
  size,
  placeholder,
  width,
  inputClassName,
  buttonClassName,
  initialValue,
}: Props) => {
  const router = useRouter();

  const toResult = (
    podcast: Pick<PodcastV2, 'id' | 'title' | 'image'> &
      Partial<Pick<PodcastV2, 'episodeCount'>> & { author?: string },
  ): SearchResult => ({
    name: podcast.title,
    label: podcast.title,
    image: podcast.image,
    meta:
      [podcast.author, episodeCountLabel(podcast.episodeCount)]
        .filter(Boolean)
        .join(' · ') || undefined,
    handleOnClick: () => {
      router.push(podcastHref(podcast.id));
    },
  });

  const resolveLink = async (term: string) => {
    const link = parseLink(term);
    if (!link) return null;
    if (!isResolvableLink(link)) return [];
    try {
      const resolved = await resolvePodcastLinkApi(term);
      return resolved.podcasts;
    } catch {
      return [];
    }
  };

  const podcastSearch = async (searchTerm: string): Promise<SearchResult[]> => {
    if (!searchTerm) return [];

    const linked = await resolveLink(searchTerm);
    if (linked) return linked.map(toResult);

    const podcasts = await searchPodcastsV2(searchTerm, 6);
    const results: SearchResult[] = podcasts.map(toResult);
    if (results.length > 0) {
      results.push({
        name: `see-all-${searchTerm}`,
        label: `See all results for “${searchTerm}”`,
        kind: 'see-all',
        handleOnClick: () => {
          router.push(searchHref(searchTerm));
        },
      });
    }
    return results;
  };

  const handleSubmit = async (searchTerm: string) => {
    const linked = await resolveLink(searchTerm);
    if (linked) {
      // A link that resolves to one show goes straight to it; otherwise the
      // hint under the box explains what happened.
      if (linked.length === 1) router.push(podcastHref(linked[0].id));
      return;
    }
    router.push(searchHref(searchTerm));
  };

  const renderHint = (inputValue: string) => {
    const link = parseLink(inputValue);
    if (!link) return null;
    const recognised = isResolvableLink(link);
    return (
      <p
        className={cn(
          'inline-flex items-center gap-2',
          recognised ? 'text-success' : 'text-ink-muted',
        )}
      >
        {recognised && (
          <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={2.4} />
        )}
        {describeLink(link)}
      </p>
    );
  };

  // A link explains itself in the hint line, so no "No shows match" for it.
  const hideEmpty = (inputValue: string) => parseLink(inputValue) !== null;

  return (
    <SearchBar
      searchQuery={podcastSearch}
      autoFocus={autoFocus}
      showButton={showButton}
      size={size}
      placeholder={placeholder}
      width={width}
      inputClassName={inputClassName}
      buttonClassName={buttonClassName}
      initialValue={initialValue}
      onSubmit={handleSubmit}
      submitLabel={submitLabelFor}
      renderHint={renderHint}
      hideEmpty={hideEmpty}
    />
  );
};

export const PodcastSearchBarV1 = () => {
  const router = useRouter();

  const podcastSearch = async (searchTerm: string): Promise<SearchResult[]> => {
    if (!searchTerm) return [];
    const podcasts = await searchPodcastsV1(searchTerm, 6);

    return podcasts.map((podcast) => ({
      name: podcast.collectionName,
      label: podcast.collectionName,
      image: podcast.artworkUrl100,
      handleOnClick: () => {
        router.push(`/podcasts/${JSON.stringify(podcast.collectionId)}`);
      },
    }));
  };

  return <SearchBar searchQuery={podcastSearch} />;
};
