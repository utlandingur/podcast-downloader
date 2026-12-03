import { cn } from '@/lib/utils';

/** Shared class recipes from the design system (pill buttons, chips, badges). */
const pillBase =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-sans transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50';

export const pill = {
  primary: cn(
    pillBase,
    'min-h-11 bg-brand px-5 text-[15px] font-semibold text-on-brand hover:bg-brand-strong',
  ),
  secondary: cn(
    pillBase,
    'min-h-11 border border-line-strong bg-surface px-[18px] text-[15px] font-medium text-ink hover:bg-surface-subtle',
  ),
  quiet: cn(
    pillBase,
    'h-10 bg-surface-muted px-3.5 text-sm font-medium text-ink hover:bg-line',
  ),
  text: cn(
    pillBase,
    'min-h-11 px-2 text-sm font-medium text-brand-strong hover:underline',
  ),
  danger: cn(
    pillBase,
    'h-9 bg-danger-tint px-3 text-[13px] font-semibold text-danger hover:opacity-90',
  ),
  tint: cn(
    pillBase,
    'h-9 bg-brand-tint px-3 text-[13px] font-semibold text-brand-strong hover:bg-brand-soft',
  ),
};

export const chip = cn(
  pillBase,
  'min-h-9 bg-brand-tint px-3 text-sm text-brand-strong hover:bg-brand-soft',
);

export const badge = {
  new: 'inline-flex shrink-0 items-center rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold tracking-[0.04em] text-brand-strong',
  downloaded:
    'inline-flex shrink-0 items-center rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-bold tracking-[0.04em] text-success',
};
