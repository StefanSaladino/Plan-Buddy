import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import {
  createSpace as createSpaceRecord,
  loadSpaceWorkspace,
} from '../services/spaceService';
import type { SpaceWorkspace } from '../types/space';
import { SpaceContext } from './space-context';

interface SpaceProviderProps {
  children: ReactNode;
}

const ACTIVE_SPACE_STORAGE_KEY = 'plan-buddy:active-space-id';

function readStoredSpaceId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_SPACE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeSpaceId(spaceId: string | null): void {
  try {
    if (spaceId) {
      window.localStorage.setItem(ACTIVE_SPACE_STORAGE_KEY, spaceId);
    } else {
      window.localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    }
  } catch {
    // Local storage is only a convenience. Database membership remains authoritative.
  }
}

/**
 * Loads every space the signed-in user belongs to and keeps one active space selected.
 */
export function SpaceProvider({ children }: SpaceProviderProps) {
  const { user, loading: authLoading } = useAuth();
  const [workspace, setWorkspace] = useState<SpaceWorkspace | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preferredSpaceId, setPreferredSpaceId] = useState<string | null>(
    readStoredSpaceId,
  );

  // Ignore stale workspace responses after identity or selection changes.
  const requestCounter = useRef(0);
  const workspaceRef = useRef<SpaceWorkspace | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    workspaceRef.current = workspace;
  }, [workspace]);

  const loadWorkspace = useCallback(
    async (requestedSpaceId: string | null, clearCurrent = false) => {
      const requestId = requestCounter.current + 1;
      requestCounter.current = requestId;

      if (!user) {
        workspaceRef.current = null;
        loadedUserIdRef.current = null;
        setWorkspace(null);
        setError(null);
        setLoading(false);
        return;
      }

      const userChanged = loadedUserIdRef.current !== user.id;
      const shouldShowLoader =
        clearCurrent || userChanged || workspaceRef.current === null;

      if (clearCurrent || userChanged) {
        workspaceRef.current = null;
        setWorkspace(null);
      }

      if (shouldShowLoader) setLoading(true);
      setError(null);

      try {
        const nextWorkspace = await loadSpaceWorkspace(user.id, requestedSpaceId);

        if (requestCounter.current !== requestId) return;

        loadedUserIdRef.current = user.id;
        workspaceRef.current = nextWorkspace;
        setWorkspace(nextWorkspace);

        const resolvedSpaceId = nextWorkspace?.activeSpace.id ?? null;
        setPreferredSpaceId(resolvedSpaceId);
        storeSpaceId(resolvedSpaceId);
      } catch (loadError) {
        if (requestCounter.current !== requestId) return;

        if (shouldShowLoader) {
          workspaceRef.current = null;
          setWorkspace(null);
        }

        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to open your Plan Buddy space.',
        );
      } finally {
        if (requestCounter.current === requestId) {
          setLoading(false);
        }
      }
    },
    [user],
  );

  const refreshWorkspace = useCallback(async () => {
    await loadWorkspace(preferredSpaceId);
  }, [loadWorkspace, preferredSpaceId]);

  const createSpace = useCallback(
    async (name: string) => {
      if (!user) {
        throw new Error('You must be signed in to create a space.');
      }

      setError(null);

      try {
        const newSpaceId = await createSpaceRecord(name);
        setPreferredSpaceId(newSpaceId);
        storeSpaceId(newSpaceId);
        await loadWorkspace(newSpaceId, true);
      } catch (createError) {
        const message =
          createError instanceof Error
            ? createError.message
            : 'Unable to create this space.';
        throw new Error(message);
      }
    },
    [loadWorkspace, user],
  );

  const switchSpace = useCallback(
    async (spaceId: string) => {
      if (workspaceRef.current?.activeSpace.id === spaceId) return;

      setPreferredSpaceId(spaceId);
      storeSpaceId(spaceId);
      await loadWorkspace(spaceId, true);
    },
    [loadWorkspace],
  );

  useEffect(() => {
    if (authLoading) return;
    void loadWorkspace(preferredSpaceId);
  }, [authLoading, loadWorkspace, preferredSpaceId]);

  const value = useMemo(
    () => ({
      workspace,
      loading: authLoading || loading,
      error,
      refreshWorkspace,
      createSpace,
      switchSpace,
    }),
    [
      authLoading,
      createSpace,
      error,
      loading,
      refreshWorkspace,
      switchSpace,
      workspace,
    ],
  );

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}
