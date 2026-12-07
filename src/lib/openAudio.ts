/** The page that helps save an episode the publisher won't let us fetch. */
export const getOpenAudioUrl = (url: string, title?: string) => {
  const params = new URLSearchParams({ url });
  if (title) params.set('title', title);
  return `/open-audio?${params.toString()}`;
};
