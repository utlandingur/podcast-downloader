'use client';

type Props = {
  title: string;
  url: string;
  compact?: boolean;
};

export const AudioPlayerCard = ({ title, url, compact }: Props) => (
  <div
    className={
      compact
        ? 'flex flex-col gap-3 border-b border-line pb-4 last:border-b-0 last:pb-0'
        : 'flex flex-col gap-3'
    }
  >
    <div className="text-sm font-semibold text-ink">{title}</div>
    <audio className="w-full accent-brand" controls preload="metadata" src={url} />
    <div className="flex flex-wrap gap-2">
      <a
        href={url}
        rel="noreferrer"
        target="_blank"
        className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-[18px] text-sm font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        Open audio file
      </a>
    </div>
  </div>
);
