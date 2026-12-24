import { supabase } from '../lib/supabase';
import type {
  CreatedSpaceInvite,
  SpaceInvite,
} from '../types/spaceInvite';

function toError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error) return error;
  return new Error(fallbackMessage);
}

async function getFunctionErrorMessage(
  error: unknown,
  fallbackMessage: string,
): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const context = (error as { context?: unknown }).context;

    if (context instanceof Response) {
      try {
        const body = (await context.clone().json()) as {
          error?: unknown;
        };

        if (typeof body.error === 'string' && body.error.trim()) {
          return body.error;
        }
      } catch {
        // Fall through to the normal error message.
      }
    }
  }

  if (
    error instanceof Error &&
    error.message &&
    !error.message.toLowerCase().includes('non-2xx')
  ) {
    return error.message;
  }

  return fallbackMessage;
}

export async function listPendingSpaceInvites(
  spaceId: string,
): Promise<SpaceInvite[]> {
  const result = await supabase
    .from('space_invites')
    .select(
      'id, space_id, email, role, token, created_by, expires_at, accepted_by, accepted_at, revoked_at, created_at',
    )
    .eq('space_id', spaceId)
    .is('accepted_at', null)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .returns<SpaceInvite[]>();

  if (result.error) {
    throw toError(result.error, 'Unable to load pending invites.');
  }

  return result.data;
}

export async function createSpaceInvite(
  spaceId: string,
  email: string,
): Promise<CreatedSpaceInvite> {
  const result = await supabase.rpc('create_space_invite', {
    target_space_id: spaceId,
    invite_email: email.trim(),
  });

  if (result.error) {
    throw toError(result.error, 'Unable to create this invite.');
  }

  const rows = result.data as CreatedSpaceInvite[] | null;
  const invite = rows?.[0];

  if (!invite) {
    throw new Error('Supabase did not return the new invite.');
  }

  return invite;
}

export interface SpaceInviteEmailResult {
  sent: boolean;
  email: string;
  inviteUrl: string | null;
  inviteCode: string;
}

// Email delivery is separate from creating the invite; failure leaves the code usable.
export async function sendSpaceInviteEmail(
  inviteId: string,
): Promise<SpaceInviteEmailResult> {
  const result = await supabase.functions.invoke('send-space-invite', {
    body: {
      inviteId,
    },
  });

  if (result.error) {
    throw new Error(
      await getFunctionErrorMessage(
        result.error,
        'The invite was created, but the email could not be sent.',
      ),
    );
  }

  const data = result.data as Partial<SpaceInviteEmailResult> | null;

  if (
    !data ||
    data.sent !== true ||
    typeof data.email !== 'string' ||
    typeof data.inviteCode !== 'string'
  ) {
    throw new Error('The invite email service returned an invalid response.');
  }

  return {
    sent: true,
    email: data.email,
    inviteUrl: typeof data.inviteUrl === 'string' ? data.inviteUrl : null,
    inviteCode: data.inviteCode,
  };
}

export async function revokeSpaceInvite(inviteId: string): Promise<void> {
  const result = await supabase.rpc('revoke_space_invite', {
    target_invite_id: inviteId,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to revoke this invite.');
  }
}

export async function acceptSpaceInvite(token: string): Promise<string> {
  const result = await supabase.rpc('accept_space_invite', {
    invite_token: token,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to accept this invite.');
  }

  if (typeof result.data !== 'string') {
    throw new Error('Supabase did not return the joined space ID.');
  }

  return result.data;
}

export async function removeSpaceMember(
  spaceId: string,
  userId: string,
): Promise<void> {
  const result = await supabase.rpc('remove_space_member', {
    target_space_id: spaceId,
    target_user_id: userId,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to remove this member.');
  }
}

export async function leaveSpace(spaceId: string): Promise<void> {
  const result = await supabase.rpc('leave_space', {
    target_space_id: spaceId,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to leave this space.');
  }
}

export async function transferSpaceOwnershipAndLeave(
  spaceId: string,
  newOwnerUserId: string,
): Promise<void> {
  const result = await supabase.rpc('transfer_space_ownership_and_leave', {
    target_space_id: spaceId,
    new_owner_user_id: newOwnerUserId,
  });

  if (result.error) {
    throw toError(
      result.error,
      'Unable to transfer ownership and leave this space.',
    );
  }
}

export async function deleteSpace(spaceId: string): Promise<void> {
  const result = await supabase.rpc('delete_space', {
    target_space_id: spaceId,
  });

  if (result.error) {
    throw toError(result.error, 'Unable to delete this space.');
  }
}
