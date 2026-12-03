import { getPageItems, getPageRange } from '../src/lib/pagination';

describe('getPageItems', () => {
  test('one page or none shows no pagination', () => {
    expect(getPageItems(1, 0)).toEqual([]);
    expect(getPageItems(1, 1)).toEqual([]);
  });

  test('nine pages or fewer lists every page', () => {
    expect(getPageItems(2, 4)).toEqual([1, 2, 3, 4]);
    expect(getPageItems(5, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test('more than nine pages collapses with ellipses', () => {
    expect(getPageItems(1, 20)).toEqual([1, 2, 'ellipsis', 20]);
    expect(getPageItems(10, 20)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]);
    expect(getPageItems(20, 20)).toEqual([1, 'ellipsis', 19, 20]);
    expect(getPageItems(3, 10)).toEqual([1, 2, 3, 4, 'ellipsis', 10]);
  });

  test('out-of-range pages are clamped', () => {
    expect(getPageItems(99, 12)).toEqual(getPageItems(12, 12));
    expect(getPageItems(-3, 12)).toEqual(getPageItems(1, 12));
  });
});

describe('getPageRange', () => {
  test('gives the shown range', () => {
    expect(getPageRange(2, 12, 37)).toEqual({ from: 13, to: 24 });
    expect(getPageRange(4, 12, 37)).toEqual({ from: 37, to: 37 });
    expect(getPageRange(1, 12, 0)).toEqual({ from: 0, to: 0 });
  });
});
