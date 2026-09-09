import { useState, type FormEvent } from 'react';
import { useSpace } from '../../hooks/useSpace';
import { clearAuthReturnPath } from '../../lib/authReturn';
import { extractSpaceInviteToken } from '../../lib/spaceInviteInput';
import { acceptSpaceInvite } from '../../services/spaceSharingService';
import { AppIcon } from '../ui/AppIcon';

interface JoinSpaceFormProps {
  buttonLabel?: string;
  onJoined?: () => void;
}

export function JoinSpaceForm({
  buttonLabel = 'Join space',
  onJoined,
}: JoinSpaceFormProps) {
  const { switchSpace } = useSpace();
  const [inviteValue, setInviteValue] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = extractSpaceInviteToken(inviteValue);

    if (!token) {
      setJoinError('Paste a valid Plan Buddy invite link or invite code.');
      return;
    }

    setJoining(true);
    setJoinError(null);

    try {
      const spaceId = await acceptSpaceInvite(token);
      clearAuthReturnPath();
      await switchSpace(spaceId);
      setInviteValue('');
      onJoined?.();
    } catch (error) {
      setJoinError(
        error instanceof Error
          ? error.message
          : 'Unable to join this space.',
      );
    } finally {
      setJoining(false);
    }
  }

  return (
    <form className="join-space-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Invite link or code</span>
        <input
          type="text"
          value={inviteValue}
          onChange={(event) => setInviteValue(event.target.value)}
          placeholder="Paste your Plan Buddy invite"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </label>

      {joinError ? (
        <p className="form-message form-message--error" role="alert">
          {joinError}
        </p>
      ) : null}

      <button
        className="primary-button"
        type="submit"
        disabled={joining || !inviteValue.trim()}
      >
        <AppIcon name="users" size={18} />
        {joining ? 'Joining…' : buttonLabel}
      </button>
    </form>
  );
}
