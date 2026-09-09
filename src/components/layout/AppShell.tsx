import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSpace } from '../../hooks/useSpace';
import { NetworkStatusBanner } from '../pwa/NetworkStatusBanner';
import { BottomNavigation } from './BottomNavigation';
import { TopBar } from './TopBar';

const pageTitles: Record<string, string> = {
  '/': 'Plan Buddy',
  '/activities': 'Activities',
  '/places': 'Saved places',
  '/recipes': 'Recipes',
  '/settings': 'Settings',
};

export function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { workspace } = useSpace();

  if (!workspace) return null;

  async function handleSignOut() {
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      // AuthProvider retains the Supabase message.
    }
  }

  const currentProfile = workspace.currentMember.profile;

  const currentFullName =
    [currentProfile.first_name, currentProfile.last_name]
      .filter(Boolean)
      .join(' ') || currentProfile.display_name;

  return (
    <div className="app-shell">
      <TopBar
        displayName={currentFullName}
        email={user?.email}
        onSignOut={() => void handleSignOut()}
        title={pageTitles[pathname] ?? 'Plan Buddy'}
        workspaceName={workspace.activeSpace.name}
      />

      <NetworkStatusBanner />

      <main className="app-content">
        <Outlet />
      </main>

      <BottomNavigation />
    </div>
  );
}
