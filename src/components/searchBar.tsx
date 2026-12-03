'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useCombobox } from 'downshift';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { LoadingSpinner } from '@/components/ui/loadingSpinner';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { SearchInput } from './ui/searchInput';

export type SearchResult = {
  name: string;
  label: string;
  image?: string;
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
  inputClassName?: string;
  buttonClassName?: string;
  /** Pre-fills the input, e.g. with the current query on a results page. */
  initialValue?: string;
  /** Called on Enter (with no suggestion highlighted) or the Search button. */
  onSubmit?: (searchTerm: string) => void;
  /** Optional line under the input, e.g. "Apple Podcasts link recognised". */
  renderHint?: (inputValue: string) => ReactNode;
};

const SEARCH_DEBOUNCE_MS = 350;

export const SearchBar = ({
  enabled = true,
  searchQuery,
  width = 'w-72 sm:w-96',
  autoFocus,
  showButton,
  inputClassName,
  buttonClassName,
  staleTime = 5 * 60 * 1000,
  queryKey,
  initialValue = '',
  onSubmit,
  renderHint,
}: SearchBarProps) => {
  const [inputValue, setInputValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue.trim());
  const inputRef = useRef<HTMLInputElement>(null);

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

  const showMenu = isOpen && inputValue.trim().length > 0;


  return (
    <div className={cn('flex flex-col items-center gap-8')}>
      <div className="flex w-full justify-center gap-2">
        <div
          className={cn(`relative flex gap-4 ${width}`)}
        >
          <SearchInput
            {...getInputProps({
              ref: inputRef,
              autoFocus,
              onFocus: () => {
                if (inputValue.trim().length > 0) openMenu();
              },
              onClick: () => {
                if (inputValue.trim().length > 0) openMenu();
              },
              onKeyDown: (event) => {
                if (
                  event.key === 'Enter' &&
                  highlightedIndex === -1 &&
                  onSubmit &&
                  inputValue.trim()
                ) {
                  event.preventDefault();
                  onSubmit(inputValue.trim());
                }
              },
              name: 'search',
              'aria-label': 'Search podcasts',
            })}
            className={inputClassName}
          />
          {showButton && (
            <Button
              className={cn('font-bold', buttonClassName)}
              onClick={() => {
                if (onSubmit && inputValue.trim()) {
                  onSubmit(inputValue.trim());
                  return;
                }
                inputRef.current?.focus();
                openMenu();
              }}
            >
              Search
            </Button>
          )}

          <ul
            {...getMenuProps()}
            className={cn(
              'absolute left-0 top-full z-20 mt-2 max-h-72 w-full overflow-hidden overflow-y-auto rounded-md border border-border/70 bg-card/95 p-2 shadow-xl backdrop-blur sm:max-h-96',
              !showMenu && 'hidden',
            )}
          >
            {showMenu && (
              <>
                {isLoading && (
                  <li className="flex justify-center p-3">
                    <LoadingSpinner />
                  </li>
                )}
                {!isLoading && searchResults.length === 0 && (
                  <li className="p-3 text-sm text-muted-foreground">
                    No results found.
                  </li>
                )}
                {!isLoading &&
                  searchResults.map((result, index) => (
                    <li
                      key={`${result.name}-${index}`}
                      className={cn(
                        'items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                        result.image
                          ? 'grid grid-cols-[64px_auto]'
                          : 'flex min-h-11 font-medium text-primary',
                        highlightedIndex === index &&
                          'bg-accent text-accent-foreground',
                      )}
                      {...getItemProps({ item: result, index })}
                    >
                      {result.image && (
                        <Image
                          src={result.image}
                          alt={`Image for podcast ${result.name}`}
                          width={64}
                          height={64}
                          className={cn('rounded-md')}
                          loading="lazy"
                        />
                      )}
                      <span className="truncate">{result.label}</span>
                    </li>
                  ))}
              </>
            )}
          </ul>
        </div>
      </div>
      {renderHint && inputValue.trim() && (
        <div className="-mt-6 w-full text-center text-sm" aria-live="polite">
          {renderHint(inputValue.trim())}
        </div>
      )}
    </div>
  );
};
