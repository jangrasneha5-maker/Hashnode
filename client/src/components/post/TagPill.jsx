import { Link } from 'react-router-dom';

export const TagPill = ({ tag, active = false, showCount = false }) => {
  if (!tag?.slug) return null;

  return (
    <Link
      to={`/tag/${tag.slug}`}
      className={`tag-pill ${active ? 'tag-pill-active' : ''}`}
    >
      <span>#{tag.name || tag.slug}</span>
      {showCount && typeof tag.postCount === 'number' && (
        <span className="tag-pill-count">{tag.postCount}</span>
      )}
    </Link>
  );
};

export default TagPill;
