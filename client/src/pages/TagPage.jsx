import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Hash } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import TopicIcon from '../components/common/TopicIcon';
import PostList from '../components/post/PostList';
import { extractErrorMessage } from '../utils/formatters';

export const TagPage = () => {
  const { slug } = useParams();
  const [tag, setTag] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setNotFound(false);

    api
      .get(`/tags/${slug}/posts`)
      .then(({ data }) => {
        if (!cancelled) {
          setTag(data?.tag || null);
          setPosts(data?.posts || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err?.response?.status === 404) {
            setNotFound(true);
          } else {
            setError(extractErrorMessage(err, 'Unable to load articles for this tag.'));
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

  if (loading) {
    return <LoadingSpinner message="Loading topic feed…" fullPage />;
  }

  if (notFound) {
    return (
      <section className="page-section">
        <div className="container">
          <EmptyState
            icon={Hash}
            title="Tag not found"
            description={`No topic exists with the slug “${slug}”.`}
            action={
              <Link to="/tags" className="btn btn-primary">
                Browse all tags
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  return (
    <section className="page-section" style={{ paddingBottom: '3.5rem' }}>
      <div className="container">
        <Link to="/tags" className="article-back-link" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={16} aria-hidden="true" />
          All tags
        </Link>

        <div className="tag-banner">
          <div className="tag-banner-identity">
            <TopicIcon slug={tag?.slug || slug} size={22} />
            <div>
              <span className="section-eyebrow">Topic Feed</span>
              <h1 className="section-title" style={{ fontSize: '1.9rem' }}>
                #{tag?.name || slug}
              </h1>
              <p className="section-subtitle">
                {posts.length} published {posts.length === 1 ? 'article' : 'articles'} under this
                topic
              </p>
            </div>
          </div>

          <Link to="/" className="btn btn-secondary btn-sm">
            Back to full feed
          </Link>
        </div>

        {error && (
          <div style={{ marginBottom: '1.5rem' }}>
            <ErrorMessage message={error} onDismiss={() => setError('')} />
          </div>
        )}

        <PostList
          posts={posts}
          emptyTitle={`No published articles under #${tag?.name || slug} yet`}
          emptyDescription="Once an author publishes an article with this tag, it will appear here."
          emptyAction={
            <Link to="/" className="btn btn-secondary">
              Explore latest articles
            </Link>
          }
        />
      </div>
    </section>
  );
};

export default TagPage;
