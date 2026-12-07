/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import { GET as searchGet } from '../src/app/api/search/route';
import { GET as podcastGet } from '../src/app/api/podcast/route';
import {
  GET as episodesGet,
  POST as episodesPost,
} from '../src/app/api/episodes/route';

const makeReq = (url: string) => new NextRequest(url, { method: 'GET' });

describe('E2E mocks for API routes', () => {
  const originalEnv = process.env.E2E_MOCKS;

  beforeAll(() => {
    process.env.E2E_MOCKS = '1';
  });

  afterAll(() => {
    if (originalEnv === undefined) {
      delete process.env.E2E_MOCKS;
    } else {
      process.env.E2E_MOCKS = originalEnv;
    }
  });

  test('search returns mocked podcasts', async () => {
    const res = await searchGet(
      makeReq('http://localhost/api/search?term=planet&source=v2'),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data[0].id).toBe(123);
  });

  test('podcast returns mocked podcast by id', async () => {
    const res = await podcastGet(
      makeReq('http://localhost/api/podcast?id=123'),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.title).toBe('Planet Money');
  });

  test('podcast returns 404 for unknown id', async () => {
    const res = await podcastGet(
      makeReq('http://localhost/api/podcast?id=999'),
    );
    expect(res.status).toBe(404);
  });

  test('episodes returns mocked episode list', async () => {
    const res = await episodesGet(
      makeReq('http://localhost/api/episodes?id=123&source=v2'),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(2);
  });

  test('episodes with a page returns that page and the total', async () => {
    const res = await episodesGet(
      makeReq('http://localhost/api/episodes?id=123&page=2&perPage=1&count=2'),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({ total: 2, page: 2, perPage: 1, capped: false });
    expect(data.items.map((e: { id: number }) => e.id)).toEqual([2]);
  });

  test('episodes searches on the server', async () => {
    const res = await episodesGet(
      makeReq('http://localhost/api/episodes?id=123&page=1&q=second'),
    );
    const data = await res.json();
    expect(data.total).toBe(1);
    expect(data.items[0].title).toBe('Episode Two');
  });

  test('episodes POST hides the listed ids, however many', async () => {
    const exclude = ['1', ...Array.from({ length: 2000 }, (_, i) => `${9e9 + i}`)];
    const res = await episodesPost(
      new NextRequest('http://localhost/api/episodes', {
        method: 'POST',
        body: JSON.stringify({ id: '123', query: { page: 1, perPage: 50, exclude } }),
      }),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.total).toBe(1);
    expect(data.items.map((e: { id: number }) => e.id)).toEqual([2]);
  });

  test('episodes POST without a page is refused', async () => {
    const res = await episodesPost(
      new NextRequest('http://localhost/api/episodes', {
        method: 'POST',
        body: JSON.stringify({ id: '123', query: {} }),
      }),
    );
    expect(res.status).toBe(400);
  });

  test('episodes returns 400 when missing id', async () => {
    const res = await episodesGet(makeReq('http://localhost/api/episodes'));
    expect(res.status).toBe(400);
  });
});
