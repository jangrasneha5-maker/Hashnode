import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import AuthForm from '../components/common/AuthForm';
import { extractErrorMessage } from '../utils/formatters';

const getPasswordStrength = (pw = '') => {
  if (!pw) return { score: 0, label: '', level: '' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', level: 'weak' };
  if (score === 2) return { score: 2, label: 'Fair', level: 'fair' };
  if (score === 3) return { score: 3, label: 'Good', level: 'good' };
  return { score: 4, label: 'Strong', level: 'strong' };
};

export const Register = () => {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const strength = getPasswordStrength(password);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthForm
      title="Create your account"
      subtitle="Start writing technical articles in Markdown with syntax highlighting."
      error={formError}
      onDismissError={() => setFormError('')}
      onSubmit={handleSubmit}
      submitLabel="Create account"
      isSubmitting={submitting}
      footerText="Already have an account?"
      footerLinkText="Log in"
      footerLinkTo="/login"
      showcaseTitle="Launch your developer publication in"
      showcaseHighlight="minutes."
    >
      <div className="form-group">
        <label htmlFor="register-name" className="form-label">
          Full name
        </label>
        <input
          id="register-name"
          type="text"
          autoComplete="name"
          className={`form-input ${fieldErrors.name ? 'form-input-error' : ''}`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
          }}
          placeholder="Jane Doe"
          required
        />
        {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="register-email" className="form-label">
          Email address
        </label>
        <input
          id="register-email"
          type="email"
          autoComplete="email"
          className={`form-input ${fieldErrors.email ? 'form-input-error' : ''}`}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
          }}
          placeholder="you@example.com"
          required
        />
        {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="register-password" className="form-label">
          Password
        </label>
        <div className="form-input-wrapper">
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className={`form-input form-input-with-toggle ${fieldErrors.password ? 'form-input-error' : ''}`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            }}
            placeholder="At least 6 characters"
            required
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide characters' : 'Reveal characters'}
            aria-pressed={showPassword}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
        {password && (
          <div className="strength-meter" aria-live="polite">
            <div className="strength-bars">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`strength-bar ${step <= strength.score ? `filled ${strength.level}` : ''}`}
                />
              ))}
            </div>
            <span className="strength-label">Strength: {strength.label}</span>
          </div>
        )}
        {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="register-confirm" className="form-label">
          Confirm password
        </label>
        <div className="form-input-wrapper">
          <input
            id="register-confirm"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            className={`form-input form-input-with-toggle ${fieldErrors.confirmPassword ? 'form-input-error' : ''}`}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
              }
            }}
            placeholder="Re-enter your password"
            required
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={showConfirm ? 'Hide confirmation characters' : 'Reveal confirmation characters'}
            aria-pressed={showConfirm}
            title={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
          >
            {showConfirm ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
        {fieldErrors.confirmPassword && (
          <span className="form-error">{fieldErrors.confirmPassword}</span>
        )}
      </div>
    </AuthForm>
  );
};

export default Register;
