import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import Avatar from '../common/Avatar';
import TagPill from './TagPill';
import { estimateReadingTime, formatDate, isSafeUrl } from '../../utils/formatters';

export const PostCard = ({ post, variant = 'default' }) => {
  const [imgError, setImgError] = useState(false);

  const isFeatured = variant === 'featured';
  const authorId = post?.author?._id || post?.author?.id;
  const authorName = post?.author?.name || 'Unknown Author';
  const displayDate = formatDate(post?.publishedAt || post?.createdAt);
  const readingTime = estimateReadingTime(post?.content || post?.excerpt);
  const hasCover = Boolean(post?.coverImage && isSafeUrl(post.coverImage) && !imgError);
  const primaryTag = post?.tags?.[0]?.name || 'Article';

  return (
    <article className={isFeatured ? 'post-card-featured' : 'post-card'}>
      <Link
        to={`/post/${post.slug}`}
        className="post-card-cover-link"
        aria-label={`Read ${post.title}`}
      >
        {hasCover ? (
          <img
            src={post.coverImage}
            alt={post.title}
            className="post-card-cover"
            loading={isFeatured ? 'eager' : 'lazy'}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="post-card-cover-fallback" aria-hidden="true">
            <span className="fallback-monogram">{`</>`}</span>
            <span className="fallback-label">#{primaryTag}</span>
          </div>
        )}
      </Link>

      <div className="post-card-body">
        {isFeatured && (
          <span className="featured-label">
            <Sparkles size={11} aria-hidden="true" />
            Latest Feature
          </span>
        )}

        <div className="post-card-author-row">
          <Avatar name={authorName} src={post?.author?.avatarUrl} size="sm" />
          <div className="post-card-author-meta">
            {authorId ? (
              <Link to={`/profile/${authorId}`} className="post-card-author-name">
                {authorName}
              </Link>
            ) : (
              <span className="post-card-author-name">{authorName}</span>
            )}
            <span className="post-card-date">{displayDate}</span>
          </div>
        </div>

        <h2 className="post-card-title">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h2>

        {post?.excerpt && <p className="post-card-excerpt">{post.excerpt}</p>}

        {Array.isArray(post?.tags) && post.tags.length > 0 && (
          <div className="post-card-tags">
            {post.tags.map((tag) => (
              <TagPill key={tag._id || tag.slug} tag={tag} />
            ))}
          </div>
        )}

        <div className="post-card-footer">
          <span className="post-read-time">
            <Clock size={13} aria-hidden="true" />
            {readingTime}
          </span>
          <Link to={`/post/${post.slug}`} className="read-more-link">
            Read article
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PostCard;
