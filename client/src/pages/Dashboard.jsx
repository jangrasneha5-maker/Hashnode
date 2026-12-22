import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileEdit,
  FileText,
  Home,
  LayoutDashboard,
  PenSquare,
  Search,
  Settings,
  Tag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/common/Avatar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import ConfirmationModal from '../components/common/ConfirmationModal';
import TagPill from '../components/post/TagPill';
import { extractErrorMessage, formatDate } from '../utils/formatters';

export const Dashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0 });
  const [activeTab, setActiveTab] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMyPosts = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/posts/mine');
      const items = data?.posts || [];
      setPosts(items);
      const published = items.filter((p) => p.status === 'published').length;
      setStats({
        total: items.length,
        published,
        drafts: items.length - published,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load your dashboard posts.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPosts();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccessMsg('');
    try {
      await api.delete(`/posts/${deleteTarget._id}`);
      const nextPosts = posts.filter((p) => p._id !== deleteTarget._id);
      setPosts(nextPosts);
      const published = nextPosts.filter((p) => p.status === 'published').length;
      setStats({
        total: nextPosts.length,
        published,
        drafts: nextPosts.length - published,
      });
      const msg = `Deleted “${deleteTarget.title}”.`;
      setSuccessMsg(msg);
      showToast(msg, 'success');
      setDeleteTarget(null);
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Could not delete the post.');
      setError(errMsg);
      showToast(errMsg, 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const normalizedQuery = query.toLowerCase().trim();
  const filteredPosts = posts.filter((post) => {
    if (activeTab === 'published' && post.status !== 'published') return false;
    if (activeTab === 'draft' && post.status !== 'draft') return false;
    if (normalizedQuery && !String(post.title || '').toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    return true;
  });

  const publishRate = stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0;
  const userId = user?._id || user?.id;

  return (
    <div className="container">
      <div className="dashboard-shell">
        <aside className="dashboard-sidebar" aria-label="Dashboard navigation">
          <div className="sidebar-profile">
            <Avatar name={user?.name} src={user?.avatarUrl} size="md" />
            <div className="sidebar-profile-meta">
              <div className="sidebar-profile-name">{user?.name || 'Author'}</div>
              <div className="sidebar-profile-role">Author Studio</div>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Studio links">
            <Link to="/dashboard" className="sidebar-nav-link active">
              <LayoutDashboard size={16} aria-hidden="true" />
              Overview
            </Link>
            <Link to="/editor/new" className="sidebar-nav-link">
              <PenSquare size={16} aria-hidden="true" />
              New Article
            </Link>
            {userId && (
              <Link to={`/profile/${userId}`} className="sidebar-nav-link">
                <UserIcon size={16} aria-hidden="true" />
                Public Profile
              </Link>
            )}
            <Link to="/settings" className="sidebar-nav-link">
              <Settings size={16} aria-hidden="true" />
              Profile Settings
            </Link>
            <div className="sidebar-divider" role="separator" />
            <Link to="/" className="sidebar-nav-link">
              <Home size={16} aria-hidden="true" />
              Public Feed
            </Link>
            <Link to="/tags" className="sidebar-nav-link">
              <Tag size={16} aria-hidden="true" />
              Explore Tags
            </Link>
          </nav>

          <div className="sidebar-tip">
            <div className="sidebar-tip-title">Writing Tip</div>
            <p className="sidebar-tip-text">
              Add at least one relevant tag before publishing so developers can discover your
              article under topic feeds.
            </p>
          </div>
        </aside>

        <section className="dashboard-main">
          <div className="dashboard-welcome-card">
            <div className="dashboard-welcome-left">
              <Avatar name={user?.name} src={user?.avatarUrl} size="lg" />
              <div>
                <span className="section-eyebrow">Author Dashboard</span>
                <h1 className="dashboard-title">
                  Welcome, {user?.name?.split(' ')[0] || 'Author'}
                </h1>
                <p className="section-subtitle">
                  Manage your drafts and published articles from one calm workspace.
                </p>
              </div>
            </div>

            <Link to="/editor/new" className="btn btn-primary btn-lg">
              <PenSquare size={16} aria-hidden="true" />
              New Post
            </Link>
          </div>

          <div className="stats-grid" aria-label="Post statistics">
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Total Posts</span>
                <span className="stat-icon-well stat-icon-total" aria-hidden="true">
                  <FileText size={16} />
                </span>
              </div>
              <div className="stat-value" data-testid="stat-total">
                {stats.total}
              </div>
              <div className="stat-meta">All drafts &amp; published stories</div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Published</span>
                <span className="stat-icon-well stat-icon-published" aria-hidden="true">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <div className="stat-value" data-testid="stat-published">
                {stats.published}
              </div>
              <div>
                <div className="stat-meta">{publishRate}% publish rate</div>
                <div className="publish-ratio-bar" aria-hidden="true">
                  <div className="publish-ratio-fill" style={{ width: `${publishRate}%` }} />
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Drafts</span>
                <span className="stat-icon-well stat-icon-draft" aria-hidden="true">
                  <FileEdit size={16} />
                </span>
              </div>
              <div className="stat-value" data-testid="stat-drafts">
                {stats.drafts}
              </div>
              <div className="stat-meta">Private until you publish</div>
            </div>
          </div>

          {error && (
            <div style={{ marginBottom: '1.25rem' }}>
              <ErrorMessage message={error} onDismiss={() => setError('')} />
            </div>
          )}

          {successMsg && (
            <div style={{ marginBottom: '1.25rem' }}>
              <ErrorMessage
                type="success"
                message={successMsg}
                onDismiss={() => setSuccessMsg('')}
              />
            </div>
          )}

          <div className="dashboard-controls">
            <div className="tab-bar" role="tablist" aria-label="Filter posts by status">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All ({stats.total})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'published'}
                className={`tab-btn ${activeTab === 'published' ? 'active' : ''}`}
                onClick={() => setActiveTab('published')}
              >
                Published ({stats.published})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'draft'}
                className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`}
                onClick={() => setActiveTab('draft')}
              >
                Drafts ({stats.drafts})
              </button>
            </div>

            {posts.length > 0 && (
              <div className="dashboard-filter-wrap">
                <Search size={14} className="search-icon" aria-hidden="true" />
                <label htmlFor="dashboard-search" className="sr-only">
                  Filter your posts
                </label>
                <input
                  id="dashboard-search"
                  type="search"
                  className="dashboard-filter-input"
                  placeholder="Filter by title…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            )}
          </div>

          {loading ? (
            <LoadingSpinner message="Loading your posts…" />
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              title={
                normalizedQuery
                  ? 'No posts match your filter'
                  : activeTab === 'all'
                  ? 'You have not written any posts yet'
                  : activeTab === 'draft'
                  ? 'No drafts saved'
                  : 'No published posts yet'
              }
              description={
                normalizedQuery
                  ? 'Try clearing your search query or switching status tabs.'
                  : activeTab === 'all'
                  ? 'Create your first technical article as a draft or publish it straight to the feed.'
                  : 'Switch tabs or start writing a new article.'
              }
              action={
                normalizedQuery ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setQuery('')}
                  >
                    Clear filter
                  </button>
                ) : (
                  <Link to="/editor/new" className="btn btn-primary">
                    <PenSquare size={15} aria-hidden="true" />
                    Write a post
                  </Link>
                )
              }
            />
          ) : (
            <div className="dashboard-list">
              {filteredPosts.map((post) => (
                <article key={post._id} className="dashboard-row">
                  <div className="dashboard-row-main">
                    <div className="dashboard-row-title-line">
                      <span
                        className={`status-badge ${
                          post.status === 'published' ? 'status-published' : 'status-draft'
                        }`}
                      >
                        <span className="status-dot" aria-hidden="true" />
                        {post.status}
                      </span>
                      <h2 className="dashboard-row-title">
                        {post.status === 'published' ? (
                          <Link to={`/post/${post.slug}`}>{post.title}</Link>
                        ) : (
                          <Link to={`/editor/${post._id}`}>{post.title}</Link>
                        )}
                      </h2>
                    </div>

                    {post.excerpt && <p className="dashboard-row-excerpt">{post.excerpt}</p>}

                    <div className="dashboard-row-meta">
                      <span>
                        {post.status === 'published'
                          ? `Published ${formatDate(post.publishedAt || post.createdAt)}`
                          : `Updated ${formatDate(post.updatedAt || post.createdAt)}`}
                      </span>
                      {Array.isArray(post.tags) && post.tags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }}>
                          {post.tags.map((tag) => (
                            <TagPill key={tag._id || tag.slug} tag={tag} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="dashboard-row-actions">
                    {post.status === 'published' && (
                      <Link to={`/post/${post.slug}`} className="btn btn-ghost btn-sm">
                        <ExternalLink size={14} aria-hidden="true" />
                        View
                      </Link>
                    )}
                    <Link to={`/editor/${post._id}`} className="btn btn-secondary btn-sm">
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => setDeleteTarget(post)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Delete article?"
        message={`This will permanently delete “${deleteTarget?.title || ''}”. This action cannot be undone.`}
        confirmLabel="Delete post"
        isDanger
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Dashboard;
