import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Feather,
  PenSquare,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import SearchBar from '../components/common/SearchBar';
import ErrorMessage from '../components/common/ErrorMessage';
import { SkeletonGrid } from '../components/common/SkeletonCard';
import PostCard from '../components/post/PostCard';
import PostList from '../components/post/PostList';
import TagPill from '../components/post/TagPill';
import { extractErrorMessage } from '../utils/formatters';

export const Feed = () => {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSearch = searchParams.get('search') || '';
  const activeTag = searchParams.get('tag') || '';
  const activePage = Math.max(parseInt(searchParams.get('page'), 10) || 1, 1);

  const [searchInput, setSearchInput] = useState(activeSearch);
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 0 });
  const [popularTags, setPopularTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/tags')
      .then(({ data }) => {
        if (!cancelled && Array.isArray(data?.tags)) {
          setPopularTags(data.tags.slice(0, 8));
        }
      })
      .catch(() => {
        // Non-fatal: feed remains usable even if tag shortcuts fail
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchPosts = async () => {
      setLoading(true);
      setError('');
      try {
        const params = { page: activePage, limit: 12 };
        if (activeSearch) params.search = activeSearch;
        if (activeTag) params.tag = activeTag;

        const { data } = await api.get('/posts', { params });
        if (!cancelled) {
          setPosts(data?.posts || []);
          setPagination(data?.pagination || { page: 1, limit: 12, total: 0, totalPages: 0 });
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractErrorMessage(err, 'Unable to load articles right now.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPosts();
    return () => {
      cancelled = true;
    };
  }, [activeSearch, activeTag, activePage]);

  const handleSearchSubmit = (value) => {
    const trimmed = String(value || '').trim();
    const next = {};
    if (trimmed) next.search = trimmed;
    if (activeTag) next.tag = activeTag;
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handlePageChange = (nextPage) => {
    const next = { page: String(nextPage) };
    if (activeSearch) next.search = activeSearch;
    if (activeTag) next.tag = activeTag;
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasFilters = Boolean(activeSearch || activeTag);
  const showFeatured = !hasFilters && activePage === 1 && posts.length >= 2;
  const featuredPost = showFeatured ? posts[0] : null;
  const gridPosts = showFeatured ? posts.slice(1) : posts;

  return (
    <>
      <section className="feed-hero">
        <div className="container feed-hero-inner">
          <div>
            <span className="hero-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              Developer Editorial Platform
            </span>
            <h1 className="hero-title">
              Write clearly. Share code.{' '}
              <span className="hero-title-serif">Build in public.</span>
            </h1>
            <p className="hero-subtitle">
              A calm publishing home for technical deep-dives, architecture notes, and
              syntax-highlighted engineering guides written by developers.
            </p>

            <div className="hero-actions">
              {isAuthenticated ? (
                <>
                  <Link to="/editor/new" className="btn btn-primary btn-lg">
                    <PenSquare size={17} aria-hidden="true" />
                    Write an article
                  </Link>
                  <Link to="/dashboard" className="btn btn-secondary btn-lg">
                    Open dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Start publishing
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link to="/tags" className="btn btn-secondary btn-lg">
                    Explore topics
                  </Link>
                </>
              )}
            </div>

            <div className="hero-highlights" aria-label="Platform features">
              <span className="hero-highlight-item">
                <Feather size={15} aria-hidden="true" />
                Markdown-first studio
              </span>
              <span className="hero-highlight-item">
                <Code2 size={15} aria-hidden="true" />
                Syntax highlighting
              </span>
              <span className="hero-highlight-item">
                <Tag size={15} aria-hidden="true" />
                Curated topic tags
              </span>
            </div>
          </div>

          <div className="hero-search-panel">
            <div className="hero-panel-header">
              <label htmlFor="hero-feed-search" className="hero-search-label">
                Search the publication
              </label>
              <span className="hero-panel-hint">
                {loading ? 'Syncing…' : `${pagination.total} live`}
              </span>
            </div>

            <SearchBar
              id="hero-feed-search"
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={handleSearchSubmit}
              placeholder="Search articles by title…"
              onClear={() => {
                setSearchInput('');
                const next = {};
                if (activeTag) next.tag = activeTag;
                setSearchParams(next);
              }}
            />

            {popularTags.length > 0 && (
              <div className="tag-shortcuts">
                <span className="tag-shortcuts-label">Browse topics</span>
                {popularTags.map((tag) => (
                  <TagPill
                    key={tag._id || tag.slug}
                    tag={tag}
                    active={activeTag === tag.slug}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          {hasFilters && (
            <div className="active-filter-banner">
              <span>
                Showing results for{' '}
                {activeSearch && <strong>“{activeSearch}”</strong>}
                {activeSearch && activeTag && ' tagged '}
                {activeTag && <strong>#{activeTag}</strong>}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearFilters}
              >
                <X size={14} aria-hidden="true" />
                Clear filters
              </button>
            </div>
          )}

          {error && (
            <div style={{ marginBottom: '1.5rem' }}>
              <ErrorMessage message={error} onDismiss={() => setError('')} />
            </div>
          )}

          {loading ? (
            <SkeletonGrid count={6} />
          ) : (
            <>
              {featuredPost && (
                <div className="featured-section">
                  <div className="section-header" style={{ marginBottom: '1rem' }}>
                    <div>
                      <span className="section-eyebrow">Spotlight</span>
                      <h2 className="section-title">Featured Story</h2>
                    </div>
                  </div>
                  <PostCard post={featuredPost} variant="featured" />
                </div>
              )}

              <div className="section-header">
                <div>
                  <span className="section-eyebrow">
                    <BookOpen size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 5, verticalAlign: '-1px' }} />
                    {hasFilters ? 'Filtered Feed' : 'Publication Feed'}
                  </span>
                  <h2 className="section-title">
                    {activeSearch
                      ? `Search results for “${activeSearch}”`
                      : activeTag
                      ? `Articles tagged #${activeTag}`
                      : showFeatured
                      ? 'More Latest Articles'
                      : 'Latest Articles'}
                  </h2>
                  <p className="section-subtitle">
                    {pagination.total} published{' '}
                    {pagination.total === 1 ? 'article' : 'articles'}
                  </p>
                </div>

                <Link to="/tags" className="btn btn-secondary btn-sm">
                  View all tags
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              <PostList
                posts={gridPosts}
                emptyTitle={hasFilters ? 'No matching articles' : 'No published articles yet'}
                emptyDescription={
                  hasFilters
                    ? 'Try a different keyword or clear your active filter to browse all published articles.'
                    : 'Be the first developer to write and publish an article on Hashnode.'
                }
                emptyAction={
                  hasFilters ? (
                    <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                      Show all articles
                    </button>
                  ) : (
                    <Link
                      to={isAuthenticated ? '/editor/new' : '/register'}
                      className="btn btn-primary"
                    >
                      {isAuthenticated ? 'Write the first post' : 'Create an account'}
                    </Link>
                  )
                }
              />

              {pagination.totalPages > 1 && (
                <nav className="pagination" aria-label="Pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activePage <= 1}
                    onClick={() => handlePageChange(activePage - 1)}
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activePage >= pagination.totalPages}
                    onClick={() => handlePageChange(activePage + 1)}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default Feed;
