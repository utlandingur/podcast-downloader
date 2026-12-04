'use client';
/* eslint-disable @next/next/no-img-element */

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useCombobox } from 'downshift';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoadingSpinner } from '@/components/ui/loadingSpinner';
import { SearchInput } from './ui/searchInput';

export type SearchResult = {
  name: string;
  label: string;
  image?: string;
  /** Second line under the title, e.g. "Publisher · 248 episodes". */
  meta?: string;
  /** "see-all" renders as the footer row of the dropdown. */
  kind?: 'see-all';
  handleOnClick?: () => void;
};

type SearchBarProps = {
  searchQuery: (searchTerm: string) => Promise<SearchResult[]>;
  staleTime?: number;
  enabled?: boolean;
  queryKey?: string[];
  width?: string;
  autoFocus?: boolean;
  showButton?: boolean;
  /** lg: the homepage hero box. md: results page and other inline uses. */
  size?: 'lg' | 'md';
  placeholder?: string;
  inputClassName?: string;
  buttonClassName?: string;
  /** Pre-fills the input, e.g. with the current query on a results page. */
  initialValue?: string;
  /** Called on Enter (with no suggestion highlighted) or the Search button. */
  onSubmit?: (searchTerm: string) => void;
  /** Label of the submit button for the current input. Defaults to "Search". */
  submitLabel?: (inputValue: string) => string;
  /** Optional line under the input, e.g. "Apple Podcasts link recognised". */
  renderHint?: (inputValue: string) => ReactNode;
  /** What the dropdown says when nothing matches. */
  renderEmpty?: (inputValue: string) => ReactNode;
  /** True when an empty result needs no dropdown (e.g. a pasted link). */
  hideEmpty?: (inputValue: string) => boolean;
};

const SEARCH_DEBOUNCE_MS = 350;

const defaultEmpty = (term: string) => (
  <div className="flex flex-col gap-1.5 px-3.5 py-[18px]">
    <span className="font-semibold text-ink">No shows match “{term}”</span>
    <span className="text-sm text-ink-muted">
      Check the spelling, or paste the show&apos;s link from Apple Podcasts,
      Spotify or its website.
    </span>
  </div>
);

export const SearchBar = ({
  enabled = true,
  searchQuery,
  width = 'w-full max-w-xl',
  autoFocus,
  showButton,
  size = 'md',
  placeholder,
  inputClassName,
  buttonClassName,
  staleTime = 5 * 60 * 1000,
  queryKey,
  initialValue = '',
  onSubmit,
  submitLabel,
  renderHint,
  renderEmpty = defaultEmpty,
  hideEmpty,
}: SearchBarProps) => {
  const [inputValue, setInputValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue.trim());
  const inputRef = useRef<HTMLInputElement>(null);
  const isLarge = size === 'lg';

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedValue(inputValue.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [inputValue]);

  const { data: searchResults = [], isLoading } = useQuery({
    queryKey: queryKey
      ? [...queryKey, debouncedValue]
      : ['search', debouncedValue],
    enabled: debouncedValue.length > 0 && enabled,
    queryFn: async ({ queryKey }) => {
      const searchTerm = queryKey[queryKey.length - 1] as string;
      return await searchQuery(searchTerm);
    },
    staleTime,
  });

  const {
    isOpen,
    highlightedIndex,
    getMenuProps,
    getInputProps,
    getItemProps,
    openMenu,
  } = useCombobox({
    items: searchResults,
    inputValue,
    itemToString: (item) => item?.label ?? '',
    onInputValueChange: ({ inputValue }) => {
      setInputValue(inputValue ?? '');
    },
    onSelectedItemChange: ({ selectedItem }) => {
      selectedItem?.handleOnClick?.();
    },
  });

  const term = inputValue.trim();
  const hasQuery = term.length > 0;
  const emptyContent =
    !isLoading && searchResults.length === 0 && !hideEmpty?.(term)
      ? renderEmpty(term)
      : null;
  const showMenu =
    isOpen &&
    hasQuery &&
    (isLoading || searchResults.length > 0 || emptyContent !== null);
  const buttonLabel = submitLabel?.(term) ?? 'Search';

  return (
    <div className={cn('relative flex flex-col', width)}>
      <div className="relative">
        <div
          className={cn(
            'flex items-center gap-2 rounded-full border-[1.5px] bg-surface transition-colors focus-within:border-brand',
            hasQuery ? 'border-brand' : 'border-line-strong',
            isLarge
              ? 'py-1.5 pl-4 pr-1.5 shadow-lift sm:pl-[22px]'
              : 'min-h-12 py-0.5 pl-4 pr-1',
          )}
        >
          <Search
            aria-hidden="true"
            className={cn(
              'shrink-0 text-ink-subtle',
              isLarge ? 'h-[22px] w-[22px]' : 'h-[18px] w-[18px]',
            )}
          />
          <SearchInput
            {...getInputProps({
              ref: inputRef,
              autoFocus,
              onFocus: () => {
                if (hasQuery) openMenu();
              },
              onClick: () => {
                if (hasQuery) openMenu();
              },
              onKeyDown: (event) => {
                if (
                  event.key === 'Enter' &&
                  highlightedIndex === -1 &&
                  onSubmit &&
                  hasQuery
                ) {
                  event.preventDefault();
                  onSubmit(term);
                }
              },
              name: 'search',
              'aria-label': 'Search podcasts',
            })}
            placeholder={placeholder}
            className={cn(
              isLarge ? 'h-12 text-base sm:text-lg' : 'h-11 text-base',
              inputClassName,
            )}
          />
          {hasQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setInputValue('');
                inputRef.current?.focus();
              }}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-subtle hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span
                className={cn(
                  'inline-flex items-center justify-center rounded-full',
                  !isLarge && !showButton && 'h-9 w-9 bg-surface-muted text-ink-muted',
                )}
              >
                <X aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
            </button>
          )}
          {showButton && (
            <button
              type="button"
              className={cn(
                'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-brand font-semibold text-on-brand transition-colors hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                isLarge
                  ? 'min-h-12 px-5 text-base sm:min-h-[52px] sm:px-[26px]'
                  : 'min-h-11 px-[18px] text-[15px]',
                buttonClassName,
              )}
              onClick={() => {
                if (onSubmit && hasQuery) {
                  onSubmit(term);
                  return;
                }
                inputRef.current?.focus();
                openMenu();
              }}
            >
              {buttonLabel}
            </button>
          )}
        </div>

        <ul
          {...getMenuProps()}
          className={cn(
            'absolute inset-x-0 top-[calc(100%+8px)] z-20 max-h-[min(70vh,30rem)] overflow-y-auto rounded-[20px] border border-line bg-surface p-2 text-left shadow-float',
            !showMenu && 'hidden',
          )}
        >
          {showMenu && (
            <>
              {isLoading && (
                <li className="flex justify-center p-4 text-ink-subtle">
                  <LoadingSpinner />
                  <span className="sr-only">Searching…</span>
                </li>
              )}
              {!isLoading && searchResults.length === 0 && (
                <li>{emptyContent}</li>
              )}
              {!isLoading &&
                searchResults.map((result, index) => {
                  const highlighted = highlightedIndex === index;
                  if (result.kind === 'see-all') {
                    return (
                      <li
                        key={`${result.name}-${index}`}
                        className={cn(
                          'mt-1 flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-line p-3 text-sm font-medium text-brand-strong',
                          highlighted && 'rounded-ds-md bg-surface-muted',
                        )}
                        {...getItemProps({ item: result, index })}
                      >
                        <span className="truncate">{result.label}</span>
                        <span className="shrink-0 font-normal text-ink-subtle">
                          Enter
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li
                      key={`${result.name}-${index}`}
                      className={cn(
                        'flex cursor-pointer items-center gap-3.5 rounded-[14px] px-3 py-2.5 text-ink',
                        highlighted && 'bg-surface-muted',
                      )}
                      {...getItemProps({ item: result, index })}
                    >
                      {result.image ? (
                        <img
                          src={result.image}
                          alt=""
                          width={48}
                          height={48}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-ds-sm bg-surface-muted object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-12 w-12 shrink-0 rounded-ds-sm bg-surface-muted"
                        />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-base font-semibold">
                          {result.label}
                        </span>
                        {result.meta && (
                          <span className="truncate text-[13px] text-ink-muted">
                            {result.meta}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-[13px] font-medium text-brand-strong">
                        Open
                      </span>
                    </li>
                  );
                })}
            </>
          )}
        </ul>
      </div>
      {renderHint && hasQuery && (
        <div
          className={cn('text-sm', isLarge ? 'mt-2.5 text-center' : 'mt-2')}
          aria-live="polite"
        >
          {renderHint(term)}
        </div>
      )}
    </div>
  );
};
