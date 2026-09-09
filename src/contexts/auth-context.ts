import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export interface SignUpProfile {
  firstName: string;
  lastName: string;
}

export interface SignUpResult {
  needsEmailConfirmation: boolean;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    profile: SignUpProfile,
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
