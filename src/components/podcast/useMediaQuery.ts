'use client';
import { useEffect, useState } from 'react';

/** Live result of a CSS media query; `fallback` until mounted. */
export const useMediaQuery = (query: string, fallback = true) => {
  const [matches, setMatches] = useState(fallback);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
};
