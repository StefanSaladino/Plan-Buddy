const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function extractSpaceInviteToken(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) return null;

  if (UUID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsedUrl = new URL(trimmed);
    const segments = parsedUrl.pathname.split('/').filter(Boolean);
    const inviteIndex = segments.findIndex(
      (segment) => segment.toLocaleLowerCase() === 'invite',
    );
    const token = inviteIndex >= 0 ? segments[inviteIndex + 1] : undefined;

    if (token && UUID_PATTERN.test(token)) {
      return token;
    }
  } catch {
    // The user may have pasted a partial or non-URL value.
  }

  return null;
}
