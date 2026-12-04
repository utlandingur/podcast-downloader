import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

type SearchInputProps = React.ComponentPropsWithoutRef<'input'>;

/**
 * Bare text field for the search box. The pill frame, icon and buttons live
 * on the wrapper (see SearchBar), so the input itself has no border.
 */
const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      className,
      type = 'search',
      placeholder = 'Podcast name or link',
      autoComplete = 'off',
      ...props
    },
    ref,
  ) => {
    return (
      <input
        ref={ref}
        // Browsers and extensions (password managers, cmux, Grammarly) tag
        // search boxes before React loads; don't rebuild the page over it.
        suppressHydrationWarning
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={cn(
          'h-11 min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle',
          // The box has its own clear button; hide the browser's.
          '[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none',
          className,
        )}
        {...props}
      />
    );
  },
);

SearchInput.displayName = 'SearchInput';

export { SearchInput };
