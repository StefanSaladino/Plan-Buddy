import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { PublicOnlyRoute } from '../components/auth/PublicOnlyRoute';
import { AppShell } from '../components/layout/AppShell';
import { SpaceGuard } from '../components/space/SpaceGuard';

const SettingsPage = lazy(() => import('../pages/SettingsPage'));

const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
);

const ActivitiesPage = lazy(() =>
  import('../pages/ActivitiesPage').then((module) => ({
    default: module.ActivitiesPage,
  })),
);

const PlacesPage = lazy(() =>
  import('../pages/PlacesPage').then((module) => ({
    default: module.PlacesPage,
  })),
);

const RecipesPage = lazy(() => import('../pages/RecipesPage'));

const InvitePage = lazy(() =>
  import('../pages/InvitePage').then((module) => ({
    default: module.InvitePage,
  })),
);

const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
);

const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
);

interface LazyRouteProps {
  children: ReactNode;
  fullPage?: boolean;
}

function RoutePageFallback() {
  return (
    <section
      className="empty-state empty-state--compact"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="route-loader__mark" aria-hidden="true">
        ◇
      </span>
      <h3>Opening this page…</h3>
      <p>Just a moment.</p>
    </section>
  );
}

function FullPageFallback() {
  return (
    <main
      className="route-loader"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="route-loader__mark" aria-hidden="true">
        ◇
      </span>
      <p>Opening Plan Buddy…</p>
    </main>
  );
}

function LazyRoute({ children, fullPage = false }: LazyRouteProps) {
  return (
    <Suspense fallback={fullPage ? <FullPageFallback /> : <RoutePageFallback />}>
      {children}
    </Suspense>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/invite/:token"
        element={
          <LazyRoute fullPage>
            <InvitePage />
          </LazyRoute>
        }
      />

      <Route element={<PublicOnlyRoute />}>
        <Route
          path="/login"
          element={
            <LazyRoute fullPage>
              <LoginPage />
            </LazyRoute>
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<SpaceGuard />}>
          <Route element={<AppShell />}>
            <Route
              index
              element={
                <LazyRoute>
                  <DashboardPage />
                </LazyRoute>
              }
            />

            <Route
              path="activities"
              element={
                <LazyRoute>
                  <ActivitiesPage />
                </LazyRoute>
              }
            />

            <Route
              path="places"
              element={
                <LazyRoute>
                  <PlacesPage />
                </LazyRoute>
              }
            />

            <Route
              path="recipes"
              element={
                <LazyRoute>
                  <RecipesPage />
                </LazyRoute>
              }
            />

            <Route
              path="settings"
              element={
                <LazyRoute>
                  <SettingsPage />
                </LazyRoute>
              }
            />
          </Route>
        </Route>
      </Route>

      <Route
        path="/404"
        element={
          <LazyRoute fullPage>
            <NotFoundPage />
          </LazyRoute>
        }
      />

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
