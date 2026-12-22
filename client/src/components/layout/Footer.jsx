import { Link } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import BrandLogo from '../common/BrandLogo';

export const Footer = () => {
  const { isAuthenticated, user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" aria-label="Hashnode home">
              <BrandLogo size={26} />
            </Link>
            <p className="footer-brand-desc">
              A calm, developer-first editorial platform for writing technical articles in
              Markdown with clean typography and syntax-highlighted code.
            </p>
          </div>

          <div>
            <h3 className="footer-col-title">Discover</h3>
            <nav className="footer-col-links" aria-label="Discover navigation">
              <Link to="/" className="footer-link">
                Home Feed
              </Link>
              <Link to="/tags" className="footer-link">
                Explore Tags
              </Link>
            </nav>
          </div>

          <div>
            <h3 className="footer-col-title">Publishing</h3>
            <nav className="footer-col-links" aria-label="Publishing navigation">
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" className="footer-link">
                    Dashboard
                  </Link>
                  <Link to="/editor/new" className="footer-link">
                    Write an article
                  </Link>
                  {(user?._id || user?.id) && (
                    <Link to={`/profile/${user._id || user.id}`} className="footer-link">
                      Public Profile
                    </Link>
                  )}
                  <Link to="/settings" className="footer-link">
                    Profile Settings
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="footer-link">
                    Log in
                  </Link>
                  <Link to="/register" className="footer-link">
                    Create an account
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {year} Hashnode Publishing Platform. Crafted for developers.</span>
          <span className="footer-tech-pill">
            <Code2 size={13} aria-hidden="true" />
            MERN · Markdown · JWT
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
