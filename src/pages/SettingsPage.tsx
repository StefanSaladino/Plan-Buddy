import { useState, type FormEvent } from 'react';
import { AppIcon } from '../components/ui/AppIcon';
import { useSpace } from '../hooks/useSpace';

export default function SettingsPage() {
  const { workspace, createSpace, switchSpace } = useSpace();
  const [newSpaceName, setNewSpaceName] = useState('');
  const [creating, setCreating] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!workspace) return null;

  async function handleCreateSpace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setActionError(null);

    try {
      await createSpace(newSpaceName);
      setNewSpaceName('');
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to create this space.',
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleSwitch(spaceId: string) {
    setSwitchingId(spaceId);
    setActionError(null);

    try {
      await switchSpace(spaceId);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to switch spaces.',
      );
    } finally {
      setSwitchingId(null);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-toolbar">
        <div>
          <p className="section-heading__eyebrow">Plan Buddy</p>
          <h2>Space settings</h2>
        </div>
      </section>

      <section className="hero-card">
        <p className="hero-card__eyebrow">Active space</p>
        <h2>{workspace.activeSpace.name}</h2>
        <p>
          {workspace.members.length}{' '}
          {workspace.members.length === 1 ? 'member' : 'members'} currently belong
          to this space.
        </p>
      </section>

      <section>
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Your spaces</p>
            <h2>Switch spaces</h2>
          </div>
        </div>

        <div className="quick-action-grid">
          {workspace.spaces.map((space) => {
            const isActive = space.id === workspace.activeSpace.id;

            return (
              <button
                className="quick-action-card"
                type="button"
                key={space.id}
                disabled={isActive || switchingId !== null}
                onClick={() => void handleSwitch(space.id)}
              >
                <span className="quick-action-card__icon" aria-hidden="true">
                  <AppIcon name={isActive ? 'check' : 'home'} />
                </span>
                <span>
                  <strong>{space.name}</strong>
                  <small>
                    {isActive ? 'Active space' : `${space.role} · switch to this space`}
                  </small>
                </span>
                <span className="quick-action-card__arrow" aria-hidden="true">
                  {switchingId === space.id ? '…' : '→'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Members</p>
            <h2>People in this space</h2>
          </div>
        </div>

        <div className="quick-action-grid">
          {workspace.members.map((member) => {
            const profile = member.profile;
            const name =
              [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
              profile.display_name;

            return (
              <article className="quick-action-card" key={member.user_id}>
                <span className="quick-action-card__icon" aria-hidden="true">
                  {name.charAt(0).toUpperCase()}
                </span>
                <span>
                  <strong>{name}</strong>
                  <small>{member.role}</small>
                </span>
              </article>
            );
          })}
        </div>
      </section>

      <section className="hero-card">
        <p className="hero-card__eyebrow">New space</p>
        <h2>Create another space</h2>
        <p>You can belong to more than one space and switch between them.</p>

        <form className="auth-form" onSubmit={handleCreateSpace}>
          <label className="field">
            <span>Space name</span>
            <input
              type="text"
              maxLength={80}
              value={newSpaceName}
              onChange={(event) => setNewSpaceName(event.target.value)}
              placeholder="Weekend plans"
              required
            />
          </label>

          {actionError ? (
            <p className="form-message form-message--error" role="alert">
              {actionError}
            </p>
          ) : null}

          <button
            className="primary-button"
            type="submit"
            disabled={creating || !newSpaceName.trim()}
          >
            <AppIcon name="plus" size={18} />
            {creating ? 'Creating…' : 'Create space'}
          </button>
        </form>
      </section>
    </div>
  );
}
