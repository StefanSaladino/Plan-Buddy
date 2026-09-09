import { useState, type FormEvent } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSpace } from '../../hooks/useSpace';
import { AppIcon } from '../ui/AppIcon';
import { BrandMark } from '../ui/BrandMark';
import { JoinSpaceForm } from './JoinSpaceForm';

export function SpaceGuard() {
  const {
    workspace,
    loading,
    error,
    refreshWorkspace,
    createSpace,
  } = useSpace();
  const { signOut } = useAuth();

  const [spaceName, setSpaceName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  async function handleCreateSpace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      await createSpace(spaceName);
      setSpaceName('');
    } catch (submitError) {
      setCreateError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to create this space.',
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) {
    return (
      <main className="route-loader" aria-live="polite">
        <span className="route-loader__mark" aria-hidden="true">
          ◇
        </span>
        <p>Opening Plan Buddy…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="workspace-error-page">
        <section className="workspace-error-card" role="alert">
          <span className="workspace-error-card__mark" aria-hidden="true">
            !
          </span>
          <p className="section-heading__eyebrow">Unable to load spaces</p>
          <h1>Something went wrong.</h1>
          <p>{error}</p>
          <button
            className="primary-button"
            type="button"
            onClick={() => void refreshWorkspace()}
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (!workspace) {
    return (
      <main className="zero-space-page">
        <section className="zero-space-shell">
          <header className="zero-space-header">
            <BrandMark size={54} />
            <div>
              <p className="section-heading__eyebrow">Welcome to Plan Buddy</p>
              <h1>No space required yet.</h1>
              <p>
                Create a new space when you are ready, or join one that someone
                has already invited you to. Your account can stay here with zero
                spaces for as long as you want.
              </p>
            </div>
          </header>

          <div className="zero-space-options">
            <section className="zero-space-option-card">
              <span className="zero-space-option-card__icon" aria-hidden="true">
                <AppIcon name="plus" />
              </span>

              <div>
                <p className="section-heading__eyebrow">Start something new</p>
                <h2>Create a space</h2>
                <p>
                  Use it by yourself or invite other people whenever you want.
                </p>
              </div>

              <form className="auth-form" onSubmit={handleCreateSpace}>
                <label className="field">
                  <span>Space name</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={spaceName}
                    onChange={(event) => setSpaceName(event.target.value)}
                    placeholder="Weekend plans"
                    required
                  />
                </label>

                {createError ? (
                  <p className="form-message form-message--error" role="alert">
                    {createError}
                  </p>
                ) : null}

                <button
                  className="primary-button"
                  type="submit"
                  disabled={creating || !spaceName.trim()}
                >
                  <AppIcon name="plus" size={18} />
                  {creating ? 'Creating…' : 'Create space'}
                </button>
              </form>
            </section>

            <section className="zero-space-option-card">
              <span className="zero-space-option-card__icon" aria-hidden="true">
                <AppIcon name="users" />
              </span>

              <div>
                <p className="section-heading__eyebrow">Already invited?</p>
                <h2>Join a space</h2>
                <p>
                  Paste the invite link or code you received. You do not need to
                  create your own space first.
                </p>
              </div>

              <JoinSpaceForm />
            </section>
          </div>

          <footer className="zero-space-footer">
            <p>You can come back and create or join a space later.</p>
            <button
              className="text-button"
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              <AppIcon name="leave" size={17} />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </footer>
        </section>
      </main>
    );
  }

  return <Outlet />;
}
