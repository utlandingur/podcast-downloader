export type PageItem = number | 'ellipsis';

/**
 * Page numbers to show. Nine pages or fewer: every page. More: the first,
 * the last and the pages either side of the current one, with ellipses
 * between. One page (or none): nothing, so no pagination is shown.
 */
export const getPageItems = (current: number, total: number): PageItem[] => {
  if (!Number.isFinite(total) || total <= 1) return [];
  const page = Math.min(Math.max(Math.trunc(current) || 1, 1), total);

  if (total <= 9) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) items.push('ellipsis');
  for (let index = start; index <= end; index += 1) items.push(index);
  if (end < total - 1) items.push('ellipsis');
  items.push(total);
  return items;
};

export const getPageRange = (page: number, perPage: number, total: number) => {
  if (total === 0) return { from: 0, to: 0 };
  const from = (page - 1) * perPage + 1;
  return { from, to: Math.min(page * perPage, total) };
};
