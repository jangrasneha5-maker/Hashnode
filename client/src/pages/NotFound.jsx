import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFound = () => (
  <section className="page-section" style={{ padding: '5rem 0' }}>
    <div className="container">
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <Compass size={24} />
        </div>
        <div className="notfound-code">404</div>
        <h1 className="empty-state-title" style={{ fontSize: '1.5rem' }}>
          Page not found
        </h1>
        <p className="empty-state-desc">
          The page you are looking for does not exist, may have been unpublished, or has moved.
        </p>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Return to home
          </Link>
          <Link to="/tags" className="btn btn-secondary">
            Explore tags
          </Link>
        </div>
      </div>
    </div>
  </section>
);

export default NotFound;
