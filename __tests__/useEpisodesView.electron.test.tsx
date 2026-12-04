/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { DownloadState } from '../src/components/downloadPodcastButton';
import { useEpisodesView } from '../src/components/episodesView/useEpisodesView.electron';
import { getEpisodePage } from '../src/lib/api/podcasts';
import { useUserStore } from '../src/hooks/useUserStore';

jest.mock('../src/lib/api/podcasts', () => ({
  getEpisodePage: jest.fn(),
}));

jest.mock('../src/hooks/useUserStore', () => ({
  useUserStore: jest.fn(),
}));

const mockGetEpisodePage = getEpisodePage as jest.Mock;
const mockUseUserStore = useUserStore as unknown as jest.Mock;

const episode = (id: number) => ({
  id,
  title: `Episode ${id}`,
  description: '',
  datePublished: new Date('2024-01-01'),
  episodeNumber: id,
  episodeUrl: `https://example.com/ep${id}.mp3`,
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useEpisodesView.electron', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    mockUseUserStore.mockImplementation((selector: (s: unknown) => unknown) =>
      selector({ user: null }),
    );
    mockGetEpisodePage.mockImplementation(async (_id, query) => ({
      items: [episode(1), episode(2)].filter(
        (e) => !query.exclude?.includes(String(e.id)),
      ),
      total: query.exclude ? 1 : 120,
      page: query.page,
      perPage: query.perPage,
      capped: false,
      hasMore: !query.exclude,
    }));
  });

  test('loads one page, reports the total, and loads more onto the list', async () => {
    mockGetEpisodePage.mockImplementation(async (_id, query) => ({
      items: [episode(query.page * 10 + 1), episode(query.page * 10 + 2)],
      total: 120,
      page: query.page,
      perPage: query.perPage,
      capped: false,
      hasMore: query.page < 3,
    }));
    const { result } = renderHook(() => useEpisodesView('p1', 120), { wrapper });
    await waitFor(() => expect(result.current.episodesToDisplay).toHaveLength(2));
    expect(result.current.total).toBe(120);
    expect(result.current.hasMore).toBe(true);
    expect(mockGetEpisodePage).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ page: 1, perPage: 50, sort: 'newest' }),
      120,
    );

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.episodesToDisplay).toHaveLength(4));
    expect(mockGetEpisodePage).toHaveBeenLastCalledWith(
      'p1',
      expect.objectContaining({ page: 2 }),
      120,
    );
    expect(result.current.episodesToDisplay.map(({ episode }) => episode.id)).toEqual([
      11, 12, 21, 22,
    ]);
  });

  test('marks episodes downloaded in this browser, and can hide them', async () => {
    localStorage.setItem('podcast-downloads:p2', JSON.stringify(['1']));
    const { result } = renderHook(() => useEpisodesView('p2', 2), { wrapper });
    await waitFor(() => expect(result.current.episodesToDisplay).toHaveLength(2));
    expect(result.current.episodesToDisplay[0].episode.downloadState).toBe(
      DownloadState.Downloaded,
    );
    expect(result.current.episodesToDisplay[1].episode.downloadState).toBeUndefined();

    act(() => result.current.setShowDownloaded(false));
    await waitFor(() => expect(result.current.episodesToDisplay).toHaveLength(1));
    expect(mockGetEpisodePage).toHaveBeenLastCalledWith(
      'p2',
      expect.objectContaining({ exclude: ['1'], page: 1 }),
      2,
    );
  });
});
