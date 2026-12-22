import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Hash, Search } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import TopicIcon from '../components/common/TopicIcon';
import { extractErrorMessage } from '../utils/formatters';

export const Tags = () => {
  const [tags, setTags] = useState([]);
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState('popular');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get('/tags')
      .then(({ data }) => {
        if (!cancelled) {
          setTags(data?.tags || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractErrorMessage(err, 'Unable to load tags.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const normalizedFilter = filter.toLowerCase().trim();
  const visibleTags = [...tags]
    .filter(
      (tag) =>
        !normalizedFilter ||
        tag.name.includes(normalizedFilter) ||
        tag.slug.includes(normalizedFilter)
    )
    .sort((a, b) => {
      if (sortBy === 'alpha') {
        return a.name.localeCompare(b.name);
      }
      return (b.postCount || 0) - (a.postCount || 0) || a.name.localeCompare(b.name);
    });

  return (
    <>
      <section className="tags-hero">
        <div className="container">
          <span className="section-eyebrow">Topics Directory</span>
          <h1 className="hero-title" style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.55rem)' }}>
            Explore developer topics
          </h1>
          <p className="hero-subtitle" style={{ marginTop: '0.75rem' }}>
            Browse curated engineering tags and jump directly into published articles by subject.
          </p>

          <div className="tags-controls">
            <div className="search-input-wrap" style={{ maxWidth: '340px', width: '100%' }}>
              <Search size={16} className="search-icon" aria-hidden="true" />
              <label htmlFor="tag-filter" className="sr-only">
                Filter tags
              </label>
              <input
                id="tag-filter"
                type="search"
                className="search-input"
                placeholder="Filter topics (e.g. react, security)…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>

            <div className="sort-toggle" role="group" aria-label="Sort tags">
              <button
                type="button"
                className={`sort-toggle-btn ${sortBy === 'popular' ? 'active' : ''}`}
                onClick={() => setSortBy('popular')}
              >
                Most articles
              </button>
              <button
                type="button"
                className={`sort-toggle-btn ${sortBy === 'alpha' ? 'active' : ''}`}
                onClick={() => setSortBy('alpha')}
              >
                A–Z
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ paddingBottom: '3.5rem' }}>
        <div className="container">
          {error && (
            <div style={{ marginBottom: '1.5rem' }}>
              <ErrorMessage message={error} onDismiss={() => setError('')} />
            </div>
          )}

          {loading ? (
            <LoadingSpinner message="Loading tags…" />
          ) : visibleTags.length === 0 ? (
            <EmptyState
              icon={Hash}
              title={normalizedFilter ? 'No matching tags' : 'No tags created yet'}
              description={
                normalizedFilter
                  ? 'Try a different keyword to find topics.'
                  : 'Tags created while writing articles will appear here automatically.'
              }
              action={
                normalizedFilter ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFilter('')}
                  >
                    Clear filter
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="tags-grid">
              {visibleTags.map((tag) => (
                <Link
                  key={tag._id || tag.slug}
                  to={`/tag/${tag.slug}`}
                  className="tag-directory-card"
                >
                  <div className="tag-card-top">
                    <TopicIcon slug={tag.slug} size={20} />
                    <ArrowRight size={17} className="tag-card-arrow" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="tag-directory-name">#{tag.name}</div>
                    <div className="tag-directory-meta">
                      {tag.postCount} published {tag.postCount === 1 ? 'article' : 'articles'}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Tags;
