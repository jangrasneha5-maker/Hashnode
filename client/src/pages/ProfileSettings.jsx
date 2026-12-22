import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Save, User as UserIcon } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/common/Avatar';
import ErrorMessage from '../components/common/ErrorMessage';
import { extractErrorMessage, isSafeUrl } from '../utils/formatters';

export const ProfileSettings = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const bioPercent = Math.min(100, Math.round((bio.length / 200) * 100));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!name.trim() || name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (bio.trim().length > 200) {
      setError('Bio cannot exceed 200 characters.');
      return;
    }
    if (avatarUrl.trim() && !isSafeUrl(avatarUrl.trim())) {
      setError('Avatar URL must be a valid http:// or https:// URL.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/users/me', {
        name: name.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      if (data?.user) {
        updateUser(data.user);
      }
      setSuccessMsg('Profile updated successfully.');
      showToast('Profile settings saved!', 'success');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not update your profile.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-section" style={{ paddingBottom: '3.5rem' }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: '1.5rem' }}>
          <div>
            <span className="section-eyebrow">Account</span>
            <h1 className="section-title" style={{ fontSize: '1.8rem' }}>
              Profile Settings
            </h1>
            <p className="section-subtitle">
              Customize how you appear to readers across your published articles.
            </p>
          </div>
          {(user?._id || user?.id) && (
            <Link to={`/profile/${user._id || user.id}`} className="btn btn-secondary btn-sm">
              <UserIcon size={14} aria-hidden="true" />
              View public profile
            </Link>
          )}
        </div>

        <div className="settings-layout">
          <div className="settings-card">
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
              Public identity
            </h2>
            <p className="section-subtitle">
              Changes appear immediately on your author card and published stories.
            </p>

            <form className="settings-form" onSubmit={handleSubmit} noValidate>
              <ErrorMessage message={error} onDismiss={() => setError('')} />
              <ErrorMessage
                type="success"
                message={successMsg}
                onDismiss={() => setSuccessMsg('')}
              />

              <div className="form-group">
                <label htmlFor="settings-name" className="form-label">
                  Display name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  required
                />
              </div>

              <div className="form-group">
                <div className="form-label-row">
                  <label htmlFor="settings-bio" className="form-label">
                    Short bio
                  </label>
                  <span className="form-hint" style={{ fontFamily: 'var(--font-mono)' }}>
                    {bio.length}/200
                  </span>
                </div>
                <textarea
                  id="settings-bio"
                  className="form-textarea"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={200}
                  placeholder="Tell readers what you build and write about…"
                />
                <div className="settings-char-bar" aria-hidden="true">
                  <div
                    className="settings-char-fill"
                    style={{
                      width: `${bioPercent}%`,
                      backgroundColor:
                        bioPercent >= 95 ? 'var(--color-danger)' : 'var(--color-accent)',
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="settings-avatar" className="form-label">
                  Avatar URL (optional)
                </label>
                <input
                  id="settings-avatar"
                  type="url"
                  className="form-input"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/your-photo.jpg"
                />
                <span className="form-hint">Must start with http:// or https://.</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid var(--color-border-subtle)',
                }}
              >
                <Link to="/dashboard" className="btn btn-secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span className="spinner-inline" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save size={15} aria-hidden="true" />
                      Save changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <aside className="settings-preview-card" aria-label="Live profile preview">
            <div className="settings-preview-banner" aria-hidden="true" />
            <div className="settings-preview-body">
              <div className="settings-preview-avatar">
                <Avatar name={name || user?.name} src={avatarUrl.trim()} size="lg" />
              </div>
              <div className="settings-preview-label">Live Preview</div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
                {name.trim() || user?.name || 'Your Name'}
              </h3>
              <p
                style={{
                  margin: '0.4rem 0 1rem',
                  fontSize: '0.9rem',
                  lineHeight: 1.55,
                  color: 'var(--color-text-muted)',
                }}
              >
                {bio.trim() || 'Developer sharing technical articles and engineering notes.'}
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                  padding: '0.7rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border-subtle)',
                  fontSize: '0.79rem',
                  color: 'var(--color-text-muted)',
                }}
              >
                <Lock size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong style={{ color: 'var(--color-text)', display: 'block' }}>
                    {user?.email}
                  </strong>
                  Private account email — never shown on your public profile.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default ProfileSettings;
