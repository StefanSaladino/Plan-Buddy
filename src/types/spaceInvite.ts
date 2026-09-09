export interface SpaceInvite {
  id: string;
  space_id: string;
  email: string | null;
  role: 'member';
  token: string;
  created_by: string;
  expires_at: string;
  accepted_by: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface CreatedSpaceInvite {
  invite_id: string;
  invite_token: string;
  normalized_email: string;
  expires_at: string;
}
