import { Search, X } from 'lucide-react';

export const SearchBar = ({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search by title…',
  id = 'feed-search',
}) => {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form className="search-bar" role="search" onSubmit={handleSubmit}>
      <div className="search-input-wrap">
        <Search size={17} className="search-icon" aria-hidden="true" />
        <label htmlFor={id} className="sr-only">
          Search articles
        </label>
        <input
          id={id}
          type="search"
          className="search-input"
          style={value ? undefined : { paddingRight: '0.85rem' }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        {value && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={onClear}
            aria-label="Clear search"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <button type="submit" className="btn btn-primary">
        Search
      </button>
    </form>
  );
};

export default SearchBar;
