import { useState, type FormEvent } from 'react';
import { Outlet } from 'react-router-dom';
import { useSpace } from '../../hooks/useSpace';

export function SpaceGuard() {
  const { workspace, loading, error, refreshWorkspace, createSpace } = useSpace();
  const [spaceName, setSpaceName] = useState('My Space');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  async function handleCreateSpace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      await createSpace(spaceName);
    } catch (submitError) {
      setCreateError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to create your first space.',
      );
    } finally {
      setCreating(false);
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
          <p className="section-heading__eyebrow">Unable to open your space</p>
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
      <main className="workspace-error-page">
        <section className="workspace-error-card">
          <span className="workspace-error-card__mark" aria-hidden="true">
            +
          </span>
          <p className="section-heading__eyebrow">First-time setup</p>
          <h1>Create your first space</h1>
          <p>
            A space can be just for you or shared with other people later.
          </p>

          <form className="auth-form" onSubmit={handleCreateSpace}>
            <label className="field">
              <span>Space name</span>
              <input
                type="text"
                maxLength={80}
                value={spaceName}
                onChange={(event) => setSpaceName(event.target.value)}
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
              {creating ? 'Creating…' : 'Create space'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return <Outlet />;
}
