import { Link } from 'react-router-dom';
import { Code2, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import ErrorMessage from './ErrorMessage';
import BrandLogo from './BrandLogo';

export const AuthForm = ({
  title,
  subtitle,
  error,
  onDismissError,
  onSubmit,
  submitLabel,
  isSubmitting,
  children,
  footerText,
  footerLinkText,
  footerLinkTo,
  showcaseTitle,
  showcaseHighlight,
  showcaseDesc,
}) => (
  <div className="auth-page">
    <aside className="auth-showcase" aria-label="Platform highlights">
      <Link to="/" aria-label="Hashnode home">
        <BrandLogo light size={32} />
      </Link>

      <div className="auth-showcase-content">
        <span className="auth-showcase-eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          Developer Publishing Studio
        </span>
        <h2 className="auth-showcase-title">
          {showcaseTitle || 'Where engineering ideas become'}{' '}
          <em>{showcaseHighlight || 'lasting articles.'}</em>
        </h2>
        <p className="auth-showcase-desc">
          {showcaseDesc ||
            'Draft in clean Markdown, preview syntax-highlighted code side by side, and publish effortlessly to a curated developer feed.'}
        </p>

        <div className="auth-feature-list">
          <div className="auth-feature-item">
            <span className="auth-feature-icon" aria-hidden="true">
              <FileText size={16} />
            </span>
            <div>
              <div className="auth-feature-title">Distraction-free Markdown editor</div>
              <div className="auth-feature-text">Write, Split, and Preview modes with live formatting.</div>
            </div>
          </div>

          <div className="auth-feature-item">
            <span className="auth-feature-icon" aria-hidden="true">
              <Code2 size={16} />
            </span>
            <div>
              <div className="auth-feature-title">Syntax-highlighted code blocks</div>
              <div className="auth-feature-text">One-click copy and clean dark theme readability.</div>
            </div>
          </div>

          <div className="auth-feature-item">
            <span className="auth-feature-icon" aria-hidden="true">
              <ShieldCheck size={16} />
            </span>
            <div>
              <div className="auth-feature-title">Safe rendering &amp; private drafts</div>
              <div className="auth-feature-text">Your unpublished notes stay private until you publish.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-showcase-footer">
        Hashnode · Editorial publishing for engineers
      </div>
    </aside>

    <div className="auth-panel">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand-mobile">
            <Link to="/" aria-label="Hashnode home">
              <BrandLogo size={28} />
            </Link>
          </div>
          <h1 className="auth-title">{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        </div>

        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <ErrorMessage message={error} onDismiss={onDismissError} />
          {children}
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isSubmitting}
            style={{ width: '100%', marginTop: '0.35rem' }}
          >
            {isSubmitting ? (
              <>
                <span className="spinner-inline" aria-hidden="true" />
                Please wait…
              </>
            ) : (
              submitLabel
            )}
          </button>
        </form>

        <div className="auth-footer">
          {footerText} <Link to={footerLinkTo}>{footerLinkText}</Link>
        </div>
      </div>
    </div>
  </div>
);

export default AuthForm;
