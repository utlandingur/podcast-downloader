'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';

export const PodcastArtwork = ({ image }: { image?: string }) => {
  const artwork = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = artwork.current;
    if (!element || !image || visible) return;
    if ('loading' in HTMLImageElement.prototype || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    // Older WebKit ignores loading="lazy". Avoid competing with search requests
    // for artwork the visitor hasn't scrolled to yet.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisible(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [image, visible]);

  return (
    <span ref={artwork} className="relative block overflow-hidden rounded-ds-md bg-surface-muted before:block before:pt-[100%]">
      {visible && image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      )}
    </span>
  );
};
