const AUTH_RETURN_STORAGE_KEY = 'plan-buddy:post-auth-return-to';

export function normalizeInternalReturnPath(
  value: string | null | undefined,
): string | null {
  if (!value) return null;

  const trimmed = value.trim();

  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\n') ||
    trimmed.includes('\r')
  ) {
    return null;
  }

  return trimmed;
}

export function storeAuthReturnPath(path: string): void {
  const safePath = normalizeInternalReturnPath(path);
  if (!safePath) return;

  try {
    window.localStorage.setItem(AUTH_RETURN_STORAGE_KEY, safePath);
  } catch {
    // Returning after authentication is a convenience; auth itself still works.
  }
}

export function readAuthReturnPath(): string | null {
  try {
    return normalizeInternalReturnPath(
      window.localStorage.getItem(AUTH_RETURN_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

export function clearAuthReturnPath(): void {
  try {
    window.localStorage.removeItem(AUTH_RETURN_STORAGE_KEY);
  } catch {
    // No action required when local storage is unavailable.
  }
}
