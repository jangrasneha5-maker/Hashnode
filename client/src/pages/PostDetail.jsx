import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, Clock, Edit3, Link2, List } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/common/Avatar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import TagPill from '../components/post/TagPill';
import MarkdownPreview from '../components/editor/MarkdownPreview';
import {
  estimateReadingTime,
  extractErrorMessage,
  extractHeadings,
  formatDate,
  isSafeUrl,
} from '../utils/formatters';

export const PostDetail = () => {
  const { slug } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setNotFound(false);
    setCoverError(false);

    api
      .get(`/posts/${slug}`)
      .then(({ data }) => {
        if (!cancelled) {
          setPost(data?.post || null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err?.response?.status === 404) {
            setNotFound(true);
          } else {
            setError(extractErrorMessage(err, 'Unable to load this article.'));
          }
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
  }, [slug]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const headings = useMemo(() => extractHeadings(post?.content || ''), [post?.content]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      showToast('Article link copied to clipboard.', 'success');
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading article…" fullPage />;
  }

  if (notFound) {
    return (
      <div className="reading-container article-page">
        <EmptyState
          title="Article not found"
          description="This article may have been unpublished, moved, or removed by its author."
          action={
            <Link to="/" className="btn btn-primary">
              Back to feed
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="reading-container article-page">
        <ErrorMessage message={error || 'Unable to load article.'} />
        <div style={{ marginTop: '1rem' }}>
          <Link to="/" className="btn btn-secondary">
            Back to feed
          </Link>
        </div>
      </div>
    );
  }

  const authorId = post.author?._id || post.author?.id;
  const currentUserId = user?._id || user?.id;
  const isOwner = Boolean(currentUserId && authorId && String(currentUserId) === String(authorId));
  const publishDate = formatDate(post.publishedAt || post.createdAt);
  const updatedDate = formatDate(post.updatedAt);
  const readingTime = estimateReadingTime(post.content);
  const showCover = Boolean(post.coverImage && isSafeUrl(post.coverImage) && !coverError);
  const hasToc = headings.length >= 2;

  return (
    <>
      <div className="reading-progress-track" aria-hidden="true">
        <div className="reading-progress-bar" style={{ width: `${readProgress}%` }} />
      </div>

      <div className="article-page">
        <div className={hasToc ? 'article-layout with-toc' : 'reading-container'}>
          <div style={{ minWidth: 0 }}>
            <div className="article-toolbar">
              <Link to="/" className="article-back-link">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to feed
              </Link>

              <div className="article-toolbar-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyLink}
                >
                  {linkCopied ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Link2 size={14} aria-hidden="true" />
                      Share
                    </>
                  )}
                </button>

                {isOwner && (
                  <Link to={`/editor/${post._id}`} className="btn btn-primary btn-sm">
                    <Edit3 size={14} aria-hidden="true" />
                    Edit post
                  </Link>
                )}
              </div>
            </div>

            <article className="article-card">
              {showCover && (
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="article-cover"
                  onError={() => setCoverError(true)}
                />
              )}

              <div className="article-inner">
                <header className="article-header">
                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="article-tags">
                      {post.tags.map((tag) => (
                        <TagPill key={tag._id || tag.slug} tag={tag} />
                      ))}
                    </div>
                  )}

                  <h1 className="article-title">{post.title}</h1>

                  <div className="article-meta-bar">
                    <Link
                      to={authorId ? `/profile/${authorId}` : '/'}
                      className="article-author-link"
                    >
                      <Avatar name={post.author?.name} src={post.author?.avatarUrl} size="md" />
                      <div>
                        <div className="article-author-name">
                          {post.author?.name || 'Unknown Author'}
                        </div>
                        <div className="article-meta-details">
                          <span className="article-meta-item">
                            <Calendar size={13} aria-hidden="true" />
                            {publishDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="article-meta-item">
                            <Clock size={13} aria-hidden="true" />
                            {readingTime}
                          </span>
                          {updatedDate && updatedDate !== publishDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Updated {updatedDate}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                </header>

                <MarkdownPreview content={post.content} />

                {post.author && (
                  <aside className="article-author-box" aria-label="About the author">
                    <Avatar name={post.author.name} src={post.author.avatarUrl} size="lg" />
                    <div>
                      <div className="article-author-box-label">Written by</div>
                      <h2 className="article-author-box-title">{post.author.name}</h2>
                      <p className="article-author-box-bio">
                        {post.author.bio ||
                          'Developer sharing technical articles and engineering notes.'}
                      </p>
                      {authorId && (
                        <Link to={`/profile/${authorId}`} className="btn btn-secondary btn-sm">
                          View author profile
                        </Link>
                      )}
                    </div>
                  </aside>
                )}
              </div>
            </article>
          </div>

          {hasToc && (
            <aside className="article-toc" aria-label="Table of contents">
              <h2 className="article-toc-title">
                <List size={13} aria-hidden="true" />
                On this page
              </h2>
              <ul className="article-toc-list">
                {headings.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`article-toc-link level-${item.level}`}
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </div>
    </>
  );
};

export default PostDetail;
