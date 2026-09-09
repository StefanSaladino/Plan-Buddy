import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { ConfirmSpaceActionDialog } from '../components/space/ConfirmSpaceActionDialog';
import { JoinSpaceForm } from '../components/space/JoinSpaceForm';
import { AppIcon } from '../components/ui/AppIcon';
import { useSpace } from '../hooks/useSpace';
import { getPublicAppOrigin } from '../lib/publicAppUrl';
import {
  createSpaceInvite,
  deleteSpace,
  leaveSpace,
  listPendingSpaceInvites,
  removeSpaceMember,
  revokeSpaceInvite,
  sendSpaceInviteEmail,
  transferSpaceOwnershipAndLeave,
} from '../services/spaceSharingService';
import type { SpaceInvite } from '../types/spaceInvite';

type ConfirmAction =
  | {
      type: 'remove-member';
      userId: string;
      name: string;
    }
  | {
      type: 'leave-space';
    }
  | {
      type: 'delete-space';
    }
  | {
      type: 'transfer-and-leave';
      userId: string;
      name: string;
    };

function formatInviteExpiry(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function getInviteLink(token: string): string {
  return `${getPublicAppOrigin()}/invite/${token}`;
}

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

export default function SettingsPage() {
  const {
    workspace,
    createSpace,
    switchSpace,
    refreshWorkspace,
  } = useSpace();

  const [newSpaceName, setNewSpaceName] = useState('');
  const [creating, setCreating] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<SpaceInvite[]>([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [generatedInvite, setGeneratedInvite] = useState<SpaceInvite | null>(
    null,
  );
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null);
  const [sendingInviteId, setSendingInviteId] = useState<string | null>(null);
  const [inviteDeliveryMessage, setInviteDeliveryMessage] = useState<{
    kind: 'success' | 'warning';
    text: string;
  } | null>(null);

  const [transferTargetId, setTransferTargetId] = useState('');
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const activeSpaceId = workspace?.activeSpace.id ?? null;
  const isOwner = workspace?.currentMember.role === 'owner';
  const memberCount = workspace?.members.length ?? 0;
  const isLastMember = memberCount === 1;

  const loadInvites = useCallback(async () => {
    if (!activeSpaceId || !isOwner) {
      setPendingInvites([]);
      return;
    }

    setInvitesLoading(true);
    setInviteError(null);

    try {
      setPendingInvites(await listPendingSpaceInvites(activeSpaceId));
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : 'Unable to load invites.',
      );
    } finally {
      setInvitesLoading(false);
    }
  }, [activeSpaceId, isOwner]);

  useEffect(() => {
    void loadInvites();
    setGeneratedInvite(null);
    setInviteEmail('');
    setInviteDeliveryMessage(null);
    setTransferTargetId('');
  }, [loadInvites]);

  if (!workspace) return null;

  const currentWorkspace = workspace;

  const transferCandidates = currentWorkspace.members.filter(
    (member) => member.user_id !== currentWorkspace.currentMember.user_id,
  );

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

  async function handleCreateInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!inviteEmail.trim()) return;

    setCreatingInvite(true);
    setInviteError(null);
    setInviteDeliveryMessage(null);
    setGeneratedInvite(null);

    try {
      const created = await createSpaceInvite(
        currentWorkspace.activeSpace.id,
        inviteEmail,
      );

      const invite: SpaceInvite = {
        id: created.invite_id,
        space_id: currentWorkspace.activeSpace.id,
        email: created.normalized_email,
        role: 'member',
        token: created.invite_token,
        created_by: currentWorkspace.currentMember.user_id,
        expires_at: created.expires_at,
        accepted_by: null,
        accepted_at: null,
        revoked_at: null,
        created_at: new Date().toISOString(),
      };

      setGeneratedInvite(invite);
      setInviteEmail('');

      try {
        await sendSpaceInviteEmail(invite.id);
        setInviteDeliveryMessage({
          kind: 'success',
          text: `Invite email sent to ${invite.email}.`,
        });
      } catch (error) {
        setInviteDeliveryMessage({
          kind: 'warning',
          text:
            error instanceof Error
              ? error.message
              : 'The invite was created, but email delivery failed. You can still copy the invite link or code.',
        });
      }

      await loadInvites();
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : 'Unable to create this invite.',
      );
    } finally {
      setCreatingInvite(false);
    }
  }

  async function handleSendInviteEmail(invite: SpaceInvite) {
    setSendingInviteId(invite.id);
    setInviteError(null);
    setInviteDeliveryMessage(null);

    try {
      await sendSpaceInviteEmail(invite.id);
      setInviteDeliveryMessage({
        kind: 'success',
        text: `Invite email sent to ${invite.email ?? 'the invited address'}.`,
      });
    } catch (error) {
      setInviteDeliveryMessage({
        kind: 'warning',
        text:
          error instanceof Error
            ? error.message
            : 'The invite email could not be sent. Copy the link or code instead.',
      });
    } finally {
      setSendingInviteId(null);
    }
  }

  async function handleCopyInvite(invite: SpaceInvite) {
    setInviteError(null);

    try {
      await copyText(getInviteLink(invite.token));
      setCopiedToken(invite.token);
      window.setTimeout(() => {
        setCopiedToken((current) =>
          current === invite.token ? null : current,
        );
      }, 1800);
    } catch {
      setInviteError('Unable to copy the invite link on this device.');
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    setRevokingInviteId(inviteId);
    setInviteError(null);

    try {
      await revokeSpaceInvite(inviteId);

      if (generatedInvite?.id === inviteId) {
        setGeneratedInvite(null);
      }

      await loadInvites();
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : 'Unable to revoke this invite.',
      );
    } finally {
      setRevokingInviteId(null);
    }
  }

  function handleTransferAndLeaveRequest() {
    const target = currentWorkspace.members.find(
      (member) => member.user_id === transferTargetId,
    );

    if (!target) {
      setActionError('Choose the member who should become the new owner.');
      return;
    }

    const targetName =
      [target.profile.first_name, target.profile.last_name]
        .filter(Boolean)
        .join(' ') || target.profile.display_name;

    setConfirmError(null);
    setConfirmAction({
      type: 'transfer-and-leave',
      userId: target.user_id,
      name: targetName,
    });
  }

  async function runConfirmedAction() {
    if (!confirmAction) return;

    setConfirmBusy(true);
    setConfirmError(null);

    try {
      if (confirmAction.type === 'remove-member') {
        await removeSpaceMember(
          currentWorkspace.activeSpace.id,
          confirmAction.userId,
        );
      } else if (confirmAction.type === 'leave-space') {
        await leaveSpace(currentWorkspace.activeSpace.id);
      } else if (confirmAction.type === 'transfer-and-leave') {
        await transferSpaceOwnershipAndLeave(
          currentWorkspace.activeSpace.id,
          confirmAction.userId,
        );
      } else {
        await deleteSpace(currentWorkspace.activeSpace.id);
      }

      setConfirmAction(null);
      await refreshWorkspace();
    } catch (error) {
      setConfirmError(
        error instanceof Error ? error.message : 'Unable to complete this action.',
      );
    } finally {
      setConfirmBusy(false);
    }
  }

  const confirmationCopy = (() => {
    if (!confirmAction) return null;

    if (confirmAction.type === 'remove-member') {
      return {
        eyebrow: 'Remove member',
        title: `Remove ${confirmAction.name}?`,
        description:
          'They will lose access to this space and its activities, places, and recipes.',
        confirmLabel: 'Remove member',
        busyLabel: 'Removing…',
      };
    }

    if (confirmAction.type === 'leave-space') {
      return {
        eyebrow: 'Leave space',
        title: `Leave “${currentWorkspace.activeSpace.name}”?`,
        description:
          'You will immediately lose access to this space. The owner can invite you again later.',
        confirmLabel: 'Leave space',
        busyLabel: 'Leaving…',
      };
    }

    if (confirmAction.type === 'transfer-and-leave') {
      return {
        eyebrow: 'Transfer ownership',
        title: `Make ${confirmAction.name} the owner and leave?`,
        description:
          'They will become the owner of this space and you will immediately lose access.',
        confirmLabel: 'Transfer & leave',
        busyLabel: 'Transferring…',
      };
    }

    return {
      eyebrow: 'Delete space',
      title: `Delete “${currentWorkspace.activeSpace.name}”?`,
      description:
        'You are the last member. This permanently deletes the space and everything stored inside it. This cannot be undone.',
      confirmLabel: 'Delete space',
      busyLabel: 'Deleting…',
    };
  })();

  return (
    <div className="page-stack settings-page">
      <section className="page-toolbar">
        <div>
          <p className="section-heading__eyebrow">Plan Buddy</p>
          <h2>Space settings</h2>
        </div>
      </section>

      <section className="hero-card settings-active-space">
        <p className="hero-card__eyebrow">Active space</p>
        <h2>{currentWorkspace.activeSpace.name}</h2>
        <p>
          {memberCount} {memberCount === 1 ? 'member' : 'members'} ·{' '}
          {isOwner ? 'You own this space' : 'You are a member'}
        </p>
      </section>

      <section className="settings-section-card">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Your spaces</p>
            <h2>Switch spaces</h2>
          </div>
        </div>

        <div className="space-switch-list">
          {currentWorkspace.spaces.map((space) => {
            const isActive = space.id === currentWorkspace.activeSpace.id;

            return (
              <button
                className={`space-switch-row${isActive ? ' is-active' : ''}`}
                type="button"
                key={space.id}
                disabled={isActive || switchingId !== null}
                onClick={() => void handleSwitch(space.id)}
              >
                <span className="space-row__icon" aria-hidden="true">
                  <AppIcon name={isActive ? 'check' : 'home'} />
                </span>
                <span className="space-row__copy">
                  <strong>{space.name}</strong>
                  <small>
                    {isActive ? 'Active space' : `${space.role} · switch`}
                  </small>
                </span>
                <span aria-hidden="true">
                  {switchingId === space.id ? '…' : isActive ? '' : '→'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="settings-section-card">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Members</p>
            <h2>People in this space</h2>
          </div>
        </div>

        <div className="member-list">
          {currentWorkspace.members.map((member) => {
            const profile = member.profile;
            const name =
              [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
              profile.display_name;
            const isCurrentUser =
              member.user_id === currentWorkspace.currentMember.user_id;

            return (
              <article className="member-row" key={member.user_id}>
                <span className="member-row__avatar" aria-hidden="true">
                  {name.charAt(0).toUpperCase()}
                </span>

                <span className="member-row__copy">
                  <strong>
                    {name}
                    {isCurrentUser ? ' · You' : ''}
                  </strong>
                  <small>{member.role}</small>
                </span>

                {isOwner && member.role === 'member' && !isCurrentUser ? (
                  <button
                    className="text-button text-button--danger"
                    type="button"
                    onClick={() => {
                      setConfirmError(null);
                      setConfirmAction({
                        type: 'remove-member',
                        userId: member.user_id,
                        name,
                      });
                    }}
                  >
                    Remove
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      {isOwner ? (
        <section className="settings-section-card invite-section">
          <div className="section-heading">
            <div>
              <p className="section-heading__eyebrow">Share this space</p>
              <h2>Invite someone</h2>
            </div>
            <AppIcon name="user-plus" />
          </div>

          <p className="settings-section-card__intro">
            Create a seven-day invite for a specific email address. Plan Buddy
            will email the invite code automatically, with a join link when a
            public app URL is configured.
          </p>

          <form className="invite-form" onSubmit={handleCreateInvite}>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="friend@example.com"
                required
              />
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={creatingInvite || !inviteEmail.trim()}
            >
              <AppIcon name="user-plus" size={18} />
              {creatingInvite ? 'Creating…' : 'Create & send invite'}
            </button>
          </form>

          {inviteError ? (
            <p className="form-message form-message--error" role="alert">
              {inviteError}
            </p>
          ) : null}

          {inviteDeliveryMessage ? (
            <p
              className={`form-message ${
                inviteDeliveryMessage.kind === 'success'
                  ? 'form-message--success'
                  : 'form-message--warning'
              }`}
              role="status"
            >
              {inviteDeliveryMessage.text}
            </p>
          ) : null}

          {generatedInvite ? (
            <div className="invite-created">
              <div>
                <strong>Invite ready</strong>
                <span>{generatedInvite.email}</span>
              </div>

              <div className="invite-code-block">
                <span>Invite code</span>
                <code>{generatedInvite.token}</code>
              </div>

              <div className="invite-link-row">
                <code>{getInviteLink(generatedInvite.token)}</code>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => void handleCopyInvite(generatedInvite)}
                >
                  <AppIcon name="copy" size={17} />
                  {copiedToken === generatedInvite.token ? 'Copied' : 'Copy link'}
                </button>
              </div>
            </div>
          ) : null}

          <div className="pending-invites">
            <div className="pending-invites__header">
              <strong>Pending invites</strong>
              <span>{pendingInvites.length}</span>
            </div>

            {invitesLoading ? (
              <p className="settings-muted">Loading invites…</p>
            ) : pendingInvites.length === 0 ? (
              <p className="settings-muted">No pending invites.</p>
            ) : (
              <div className="pending-invite-list">
                {pendingInvites.map((invite) => (
                  <article className="pending-invite-row" key={invite.id}>
                    <span className="space-row__icon" aria-hidden="true">
                      <AppIcon name="mail" />
                    </span>

                    <span className="space-row__copy">
                      <strong>{invite.email ?? 'Invite link'}</strong>
                      <small>Expires {formatInviteExpiry(invite.expires_at)}</small>
                    </span>

                    <div className="pending-invite-row__actions">
                      <button
                        className="icon-button"
                        type="button"
                        disabled={sendingInviteId === invite.id}
                        aria-label={`Send invite email to ${invite.email ?? 'member'}`}
                        onClick={() => void handleSendInviteEmail(invite)}
                      >
                        <AppIcon name="mail" size={17} />
                      </button>

                      <button
                        className="icon-button"
                        type="button"
                        aria-label={`Copy invite for ${invite.email ?? 'member'}`}
                        onClick={() => void handleCopyInvite(invite)}
                      >
                        <AppIcon name="copy" size={17} />
                      </button>

                      <button
                        className="icon-button icon-button--danger"
                        type="button"
                        disabled={revokingInviteId === invite.id}
                        aria-label={`Revoke invite for ${invite.email ?? 'member'}`}
                        onClick={() => void handleRevokeInvite(invite.id)}
                      >
                        <AppIcon name="close" size={17} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      <section className="settings-section-card">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Join another space</p>
            <h2>Have an invite?</h2>
          </div>
          <AppIcon name="users" />
        </div>

        <p className="settings-section-card__intro">
          Paste an invite link or invite code to add another space to your
          account.
        </p>

        <JoinSpaceForm buttonLabel="Join another space" />
      </section>

      <section className="hero-card new-space-card">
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

      {isOwner && isLastMember ? (
        <section className="settings-danger-zone">
          <div>
            <p className="section-heading__eyebrow">Last member</p>
            <h2>Delete this space</h2>
            <p>
              You are the only member left. Deleting the space permanently
              removes all of its activities, places, recipes, and pending
              invites.
            </p>
          </div>

          <button
            className="danger-button"
            type="button"
            onClick={() => {
              setConfirmError(null);
              setConfirmAction({ type: 'delete-space' });
            }}
          >
            <AppIcon name="trash" size={17} />
            Delete space
          </button>
        </section>
      ) : null}

      {!isOwner ? (
        <section className="settings-danger-zone">
          <div>
            <p className="section-heading__eyebrow">Leave space</p>
            <h2>Remove this space from your account</h2>
            <p>
              You will lose access immediately. The owner can invite you again
              later.
            </p>
          </div>

          <button
            className="danger-button"
            type="button"
            onClick={() => {
              setConfirmError(null);
              setConfirmAction({ type: 'leave-space' });
            }}
          >
            <AppIcon name="leave" size={17} />
            Leave space
          </button>
        </section>
      ) : null}

      {isOwner && !isLastMember ? (
        <section className="settings-danger-zone ownership-transfer-zone">
          <div>
            <p className="section-heading__eyebrow">Owner exit</p>
            <h2>Transfer ownership and leave</h2>
            <p>
              A shared space cannot be deleted while other members remain.
              Choose who should become the new owner, then you can leave.
            </p>

            <label className="field ownership-transfer-field">
              <span>New owner</span>
              <select
                value={transferTargetId}
                onChange={(event) => setTransferTargetId(event.target.value)}
              >
                <option value="">Choose a member</option>
                {transferCandidates.map((member) => {
                  const profile = member.profile;
                  const name =
                    [profile.first_name, profile.last_name]
                      .filter(Boolean)
                      .join(' ') || profile.display_name;

                  return (
                    <option value={member.user_id} key={member.user_id}>
                      {name}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>

          <button
            className="danger-button"
            type="button"
            disabled={!transferTargetId}
            onClick={handleTransferAndLeaveRequest}
          >
            <AppIcon name="leave" size={17} />
            Transfer & leave
          </button>
        </section>
      ) : null}

      {confirmAction && confirmationCopy ? (
        <ConfirmSpaceActionDialog
          eyebrow={confirmationCopy.eyebrow}
          title={confirmationCopy.title}
          description={confirmationCopy.description}
          confirmLabel={confirmationCopy.confirmLabel}
          busyLabel={confirmationCopy.busyLabel}
          busy={confirmBusy}
          error={confirmError}
          onCancel={() => {
            if (confirmBusy) return;
            setConfirmAction(null);
            setConfirmError(null);
          }}
          onConfirm={runConfirmedAction}
        />
      ) : null}
    </div>
  );
}
