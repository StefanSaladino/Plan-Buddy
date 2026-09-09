import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuth } from '../hooks/useAuth';
import { useSpace } from '../hooks/useSpace';
import {
  clearAuthReturnPath,
  storeAuthReturnPath,
} from '../lib/authReturn';
import { acceptSpaceInvite } from '../services/spaceSharingService';

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function InvitePage() {
  const navigate = useNavigate();
  const { token = '' } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { switchSpace } = useSpace();
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const invitePath = `/invite/${token}`;
  const validToken = isUuid(token);

  useEffect(() => {
    if (validToken) {
      storeAuthReturnPath(invitePath);
    }
  }, [invitePath, validToken]);

  async function handleJoin() {
    if (!validToken) return;

    setJoining(true);
    setJoinError(null);

    try {
      const spaceId = await acceptSpaceInvite(token);
      clearAuthReturnPath();
      await switchSpace(spaceId);
      navigate('/', { replace: true });
    } catch (error) {
      setJoinError(
        error instanceof Error ? error.message : 'Unable to accept this invite.',
      );
    } finally {
      setJoining(false);
    }
  }

  function goHome() {
    clearAuthReturnPath();
    navigate('/', { replace: true });
  }

  if (authLoading) {
    return (
      <main className="route-loader" aria-live="polite">
        <span className="route-loader__mark" aria-hidden="true">
          ◇
        </span>
        <p>Opening invite…</p>
      </main>
    );
  }

  if (!validToken) {
    return (
      <main className="invite-page">
        <section className="invite-card">
          <BrandMark size={54} />
          <p className="section-heading__eyebrow">Plan Buddy invite</p>
          <h1>This invite link is not valid.</h1>
          <p>Ask the space owner to send you a new invitation.</p>

          {user ? (
            <button className="primary-button" type="button" onClick={goHome}>
              Go to Plan Buddy
            </button>
          ) : (
            <Link className="primary-button" to="/login">
              Sign in
            </Link>
          )}
        </section>
      </main>
    );
  }

  if (!user) {
    const encodedReturn = encodeURIComponent(invitePath);

    return (
      <main className="invite-page">
        <section className="invite-card">
          <BrandMark size={54} />

          <p className="section-heading__eyebrow">You’ve been invited</p>
          <h1>Join a Plan Buddy space</h1>
          <p>
            Sign in with the email address that received this invite, or create
            an account first. The invitation will be waiting when you finish.
          </p>

          <div className="invite-card__actions">
            <Link
              className="primary-button"
              to={`/login?returnTo=${encodedReturn}`}
            >
              Sign in
            </Link>

            <Link
              className="secondary-button"
              to={`/login?mode=register&returnTo=${encodedReturn}`}
            >
              Create account
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="invite-page">
      <section className="invite-card">
        <BrandMark size={54} />

        <p className="section-heading__eyebrow">Space invitation</p>
        <h1>Ready to join?</h1>
        <p>
          This invitation is tied to the email address it was created for. Join
          the space to add it to your Plan Buddy account.
        </p>

        {joinError ? (
          <p className="form-message form-message--error" role="alert">
            {joinError}
          </p>
        ) : null}

        <div className="invite-card__actions">
          <button
            className="primary-button"
            type="button"
            disabled={joining}
            onClick={() => void handleJoin()}
          >
            {joining ? 'Joining…' : 'Join space'}
          </button>

          <button
            className="secondary-button"
            type="button"
            disabled={joining}
            onClick={goHome}
          >
            Not now
          </button>
        </div>
      </section>
    </main>
  );
}
