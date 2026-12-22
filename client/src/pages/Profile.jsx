import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Calendar, Settings, Tag, User as UserIcon } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import Avatar from '../components/common/Avatar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import PostList from '../components/post/PostList';
import { extractErrorMessage, formatDate } from '../utils/formatters';

export const Profile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState(null);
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
      .get(`/users/${id}`)
      .then(({ data }) => {
        if (!cancelled) {
          setProfile(data?.user || null);
          setPosts(data?.posts || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err?.response?.status === 404 || err?.response?.status === 400) {
            setNotFound(true);
          } else {
            setError(extractErrorMessage(err, 'Unable to load author profile.'));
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
  }, [id]);

  const topicCount = useMemo(() => {
    const unique = new Set();
    posts.forEach((post) => {
      (post.tags || []).forEach((tag) => {
        if (tag?.slug) unique.add(tag.slug);
      });
    });
    return unique.size;
  }, [posts]);

  if (loading) {
    return <LoadingSpinner message="Loading profile…" fullPage />;
  }

  if (notFound) {
    return (
      <section className="page-section">
        <div className="container">
          <EmptyState
            icon={UserIcon}
            title="Author not found"
            description="We could not find a developer profile with that link."
            action={
              <Link to="/" className="btn btn-primary">
                Back to feed
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className="page-section">
        <div className="container">
          <ErrorMessage message={error || 'Profile unavailable.'} />
        </div>
      </section>
    );
  }

  const currentUserId = currentUser?._id || currentUser?.id;
  const isOwnProfile = Boolean(
    currentUserId && String(currentUserId) === String(profile._id || profile.id)
  );

  return (
    <section className="page-section" style={{ paddingBottom: '3.5rem' }}>
      <div className="container">
        <div className="profile-header-card">
          <div className="profile-cover-strip" aria-hidden="true" />
          <div className="profile-header-body">
            <div className="profile-identity">
              <Avatar name={profile.name} src={profile.avatarUrl} size="lg" />
              <h1 className="profile-name">{profile.name}</h1>
              <p className="profile-bio">
                {profile.bio || 'Developer sharing technical articles and engineering notes.'}
              </p>
              <div className="profile-meta-row">
                <span className="profile-meta-item">
                  <Calendar size={14} aria-hidden="true" />
                  Joined {formatDate(profile.createdAt)}
                </span>
                <span className="profile-meta-item">
                  <BookOpen size={14} aria-hidden="true" />
                  {posts.length} published {posts.length === 1 ? 'article' : 'articles'}
                </span>
                {topicCount > 0 && (
                  <span className="profile-meta-item">
                    <Tag size={14} aria-hidden="true" />
                    {topicCount} {topicCount === 1 ? 'topic' : 'topics'}
                  </span>
                )}
              </div>
            </div>

            {isOwnProfile && (
              <Link to="/settings" className="btn btn-secondary">
                <Settings size={16} aria-hidden="true" />
                Edit profile
              </Link>
            )}
          </div>
        </div>

        <div className="section-header">
          <div>
            <span className="section-eyebrow">Publications</span>
            <h2 className="section-title">Published Articles</h2>
          </div>
        </div>

        <PostList
          posts={posts}
          emptyTitle="No published articles yet"
          emptyDescription={
            isOwnProfile
              ? 'Publish an article from your dashboard to feature it on your public profile.'
              : `${profile.name} has not published any articles yet.`
          }
          emptyAction={
            isOwnProfile ? (
              <Link to="/editor/new" className="btn btn-primary">
                Write an article
              </Link>
            ) : null
          }
        />
      </div>
    </section>
  );
};

export default Profile;
