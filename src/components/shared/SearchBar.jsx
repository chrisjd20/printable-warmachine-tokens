import { useRef, useEffect } from 'preact/hooks';
import { signal } from '@preact/signals';

export function SearchBar({ value, onInput, placeholder = 'Search...' }) {
  const inputRef = useRef(null);
  
  return (
    <div class="search-wrapper">
      <input
        ref={inputRef}
        type="search"
        class="search-input"
        value={value}
        onInput={(e) => onInput(e.target.value)}
        placeholder={placeholder}
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck={false}
      />
      {value && (
        <button 
          class="search-clear" 
          onClick={() => {
            onInput('');
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

