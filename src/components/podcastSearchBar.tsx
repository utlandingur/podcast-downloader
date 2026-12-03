'use client';
import { useRouter } from 'next/navigation';
import { SearchBar } from '@/components/searchBar';
import type { SearchResult } from '@/components/searchBar';
import {
  resolvePodcastLinkApi,
  searchPodcastsV1,
  searchPodcastsV2,
} from '@/lib/api/podcasts';
import { describeLink, parseLink } from '@/lib/podcastLinks';
import { cn } from '@/lib/utils';
import type { PodcastV2 } from '@/types/podcasts';

type Props = {
  autoFocus?: boolean;
  showButton?: boolean;
  width?: string;
  inputClassName?: string;
  buttonClassName?: string;
  initialValue?: string;
};

const podcastHref = (id: number | string) =>
  `/podcasts/v2/${encodeURIComponent(String(id))}`;

const searchHref = (term: string) =>
  `/search?${new URLSearchParams({ q: term }).toString()}`;

export const PodcastSearchBar = ({
  autoFocus,
  showButton,
  width,
  inputClassName,
  buttonClassName,
  initialValue,
}: Props) => {
  const router = useRouter();

  const toResult = (podcast: Pick<PodcastV2, 'id' | 'title' | 'image'>) => ({
    name: podcast.title,
    label: podcast.title,
    image: podcast.image,
    handleOnClick: () => {
      router.push(podcastHref(podcast.id));
    },
  });

  const resolveLink = async (term: string) => {
    const link = parseLink(term);
    if (!link) return null;
    if (link.kind !== 'apple' && link.kind !== 'rss') return [];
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
    const recognised = link.kind === 'apple' || link.kind === 'rss';
    return (
      <p
        className={cn(
          recognised
            ? 'text-green-700 dark:text-green-400'
            : 'text-muted-foreground',
        )}
      >
        {describeLink(link)}
      </p>
    );
  };

  return (
    <SearchBar
      searchQuery={podcastSearch}
      autoFocus={autoFocus}
      showButton={showButton}
      width={width}
      inputClassName={inputClassName}
      buttonClassName={buttonClassName}
      initialValue={initialValue}
      onSubmit={handleSubmit}
      renderHint={renderHint}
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
