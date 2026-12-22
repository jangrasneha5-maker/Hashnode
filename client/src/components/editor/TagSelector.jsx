import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import api from '../../api/axios';
import { extractErrorMessage } from '../../utils/formatters';

export const TagSelector = ({
  availableTags = [],
  selectedSlugs = [],
  onChange,
  onTagCreated,
  maxTags = 5,
}) => {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [tagError, setTagError] = useState('');

  const normalizedQuery = query.toLowerCase().trim();

  const matchingTags = availableTags.filter((tag) => {
    const notSelected = !selectedSlugs.includes(tag.slug);
    if (!notSelected) return false;
    if (!normalizedQuery) return true;
    return tag.name.includes(normalizedQuery) || tag.slug.includes(normalizedQuery);
  });

  const exactMatch = availableTags.find(
    (tag) => tag.name === normalizedQuery || tag.slug === normalizedQuery
  );

  const addSlug = (slug) => {
    setTagError('');
    if (selectedSlugs.includes(slug)) return;
    if (selectedSlugs.length >= maxTags) {
      setTagError(`You can attach up to ${maxTags} tags per article.`);
      return;
    }
    onChange([...selectedSlugs, slug]);
    setQuery('');
  };

  const removeSlug = (slug) => {
    setTagError('');
    onChange(selectedSlugs.filter((item) => item !== slug));
  };

  const handleCreateTag = async () => {
    if (!normalizedQuery) return;
    if (selectedSlugs.length >= maxTags) {
      setTagError(`You can attach up to ${maxTags} tags per article.`);
      return;
    }

    if (exactMatch) {
      addSlug(exactMatch.slug);
      return;
    }

    setCreating(true);
    setTagError('');
    try {
      const { data } = await api.post('/tags', { name: normalizedQuery });
      if (data?.tag) {
        onTagCreated?.(data.tag);
        onChange([...selectedSlugs, data.tag.slug]);
        setQuery('');
      }
    } catch (err) {
      // If backend says tag already exists (409), attach it cleanly
      const existingTag = err?.response?.data?.tag;
      if (err?.response?.status === 409 && existingTag?.slug) {
        onTagCreated?.(existingTag);
        if (!selectedSlugs.includes(existingTag.slug)) {
          onChange([...selectedSlugs, existingTag.slug]);
        }
        setQuery('');
      } else {
        setTagError(extractErrorMessage(err, 'Could not create tag.'));
      }
    } finally {
      setCreating(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (exactMatch) {
        addSlug(exactMatch.slug);
      } else if (normalizedQuery) {
        handleCreateTag();
      }
    }
  };

  return (
    <div className="tag-selector">
      <label htmlFor="tag-input" className="form-label">
        Tags ({selectedSlugs.length}/{maxTags})
      </label>

      {selectedSlugs.length > 0 && (
        <div className="selected-tags-row">
          {selectedSlugs.map((slug) => {
            const info = availableTags.find((t) => t.slug === slug);
            return (
              <span key={slug} className="selected-tag-chip">
                <span>#{info?.name || slug}</span>
                <button
                  type="button"
                  onClick={() => removeSlug(slug)}
                  aria-label={`Remove tag ${info?.name || slug}`}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      <div className="tag-input-row">
        <input
          id="tag-input"
          type="text"
          className="form-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (tagError) setTagError('');
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search or create a tag (e.g. javascript)"
          maxLength={40}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleCreateTag}
          disabled={!normalizedQuery || creating}
        >
          <Plus size={15} aria-hidden="true" />
          {creating ? 'Adding…' : exactMatch ? 'Select' : 'Add'}
        </button>
      </div>

      {tagError && <span className="form-error">{tagError}</span>}

      {matchingTags.length > 0 && (
        <div className="tag-suggestions" aria-label="Suggested tags">
          {matchingTags.slice(0, 8).map((tag) => (
            <button
              key={tag._id || tag.slug}
              type="button"
              className="tag-suggestion-btn"
              onClick={() => addSlug(tag.slug)}
            >
              + #{tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TagSelector;
