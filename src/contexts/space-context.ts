import { createContext } from 'react';
import type { SpaceWorkspace } from '../types/space';

export interface SpaceContextValue {
  workspace: SpaceWorkspace | null;
  loading: boolean;
  error: string | null;
  refreshWorkspace: () => Promise<void>;
  createSpace: (name: string) => Promise<void>;
  switchSpace: (spaceId: string) => Promise<void>;
}

export const SpaceContext = createContext<SpaceContextValue | undefined>(undefined);
