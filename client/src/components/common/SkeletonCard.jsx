export const SkeletonCard = () => (
  <div className="skeleton-card" aria-hidden="true">
    <div className="skeleton skeleton-cover" />
    <div className="skeleton-body">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div className="skeleton" style={{ width: 28, height: 28, borderRadius: '50%' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="skeleton" style={{ height: 11, width: '48%' }} />
          <div className="skeleton" style={{ height: 9, width: '32%' }} />
        </div>
      </div>
      <div className="skeleton" style={{ height: 20, width: '92%' }} />
      <div className="skeleton" style={{ height: 20, width: '68%' }} />
      <div className="skeleton" style={{ height: 13, width: '100%', marginTop: 4 }} />
      <div className="skeleton" style={{ height: 13, width: '80%' }} />
      <div style={{ display: 'flex', gap: '0.4rem', marginTop: 8 }}>
        <div className="skeleton" style={{ height: 22, width: 64, borderRadius: 999 }} />
        <div className="skeleton" style={{ height: 22, width: 56, borderRadius: 999 }} />
      </div>
    </div>
  </div>
);

export const SkeletonGrid = ({ count = 6 }) => (
  <div className="post-grid" aria-busy="true" aria-label="Loading articles">
    {Array.from({ length: count }).map((_, index) => (
      <SkeletonCard key={index} />
    ))}
  </div>
);

export default SkeletonCard;
