import PostCard from './PostCard';
import EmptyState from '../common/EmptyState';

export const PostList = ({
  posts = [],
  columns = 3,
  emptyTitle = 'No articles found',
  emptyDescription = 'Published articles will appear here once authors share them.',
  emptyAction = null,
}) => {
  if (!posts || posts.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={`post-grid ${columns === 2 ? 'post-grid-two' : ''}`}>
      {posts.map((post) => (
        <PostCard key={post._id || post.slug} post={post} />
      ))}
    </div>
  );
};

export default PostList;
