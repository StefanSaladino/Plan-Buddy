import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { useAuth } from '../../hooks/useAuth';
import {
  normalizeInternalReturnPath,
  readAuthReturnPath,
  storeAuthReturnPath,
} from '../../lib/authReturn';

interface LoginLocationState {
  from?: string;
}

type AuthMode = 'sign-in' | 'register';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, authError, clearAuthError } = useAuth();

  const query = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  const queryReturn = normalizeInternalReturnPath(query.get('returnTo'));
  const locationState = location.state as LoginLocationState | null;
  const stateReturn = normalizeInternalReturnPath(locationState?.from);
  const destination = queryReturn ?? stateReturn ?? readAuthReturnPath() ?? '/';

  const initialMode: AuthMode =
    query.get('mode') === 'register' ? 'register' : 'sign-in';

  if (destination !== '/') {
    storeAuthReturnPath(destination);
  }

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null,
  );

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setFormError(null);
    setConfirmationEmail(null);
    clearAuthError();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    clearAuthError();

    try {
      if (mode === 'sign-in') {
        await signIn(email, password);
        navigate(destination, { replace: true });
        return;
      }

      if (!firstName.trim()) {
        setFormError('First name is required.');
        return;
      }

      if (password.length < 8) {
        setFormError('Use a password with at least 8 characters.');
        return;
      }

      if (password !== confirmPassword) {
        setFormError('The passwords do not match.');
        return;
      }

      const result = await signUp(email, password, {
        firstName,
        lastName,
      });

      if (result.needsEmailConfirmation) {
        setConfirmationEmail(email.trim());
        setPassword('');
        setConfirmPassword('');
        return;
      }

      navigate(destination, { replace: true });
    } catch {
      // AuthProvider stores Supabase authentication errors.
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmationEmail) {
    return (
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="confirmation-title">
          <div className="auth-card__brand" aria-hidden="true">
            <BrandMark size={52} />
          </div>

          <p className="auth-card__eyebrow">Account created</p>
          <h1 id="confirmation-title">Check your email</h1>
          <p className="auth-card__intro">
            We sent a confirmation link to <strong>{confirmationEmail}</strong>.
            Verify your account, then sign in. Plan Buddy will continue your
            pending invite automatically.
          </p>

          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setConfirmationEmail(null);
              setMode('sign-in');
              clearAuthError();
            }}
          >
            Back to sign in
          </button>

          <p className="auth-card__privacy">
            If it does not arrive right away, check your spam or junk folder.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-card__brand" aria-hidden="true">
          <BrandMark size={52} />
        </div>

        <p className="auth-card__eyebrow">Plan Buddy</p>
        <h1 id="login-title">
          {mode === 'sign-in' ? 'Welcome back' : 'Create your account'}
        </h1>

        <p className="auth-card__intro">
          {mode === 'sign-in'
            ? 'Open your spaces, activities, places, and recipes.'
            : 'Create an account, start a space, or join one shared with you.'}
        </p>

        <div
          className="segmented-control auth-mode-toggle"
          aria-label="Authentication mode"
        >
          <button
            className={mode === 'sign-in' ? 'is-active' : ''}
            type="button"
            aria-pressed={mode === 'sign-in'}
            onClick={() => changeMode('sign-in')}
          >
            Sign in
          </button>

          <button
            className={mode === 'register' ? 'is-active' : ''}
            type="button"
            aria-pressed={mode === 'register'}
            onClick={() => changeMode('register')}
          >
            Create account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' ? (
            <>
              <label className="field">
                <span>First name</span>
                <input
                  type="text"
                  name="firstName"
                  autoComplete="given-name"
                  maxLength={80}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>
                  Last name <small>optional</small>
                </span>
                <input
                  type="text"
                  name="lastName"
                  autoComplete="family-name"
                  maxLength={80}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                />
              </label>
            </>
          ) : null}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>

          {mode === 'register' ? (
            <label className="field">
              <span>Confirm password</span>
              <input
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                required
              />
            </label>
          ) : null}

          {formError || authError ? (
            <p className="form-message form-message--error" role="alert">
              {formError ?? authError}
            </p>
          ) : null}

          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting
              ? mode === 'sign-in'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'sign-in'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="auth-card__privacy">
          Your account only sees spaces you created or joined.
        </p>
      </section>
    </main>
  );
}
