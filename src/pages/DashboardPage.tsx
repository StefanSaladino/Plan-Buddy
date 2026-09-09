import { Link } from 'react-router-dom';
import { InstallAppCard } from '../components/pwa/InstallAppCard';
import { AppIcon } from '../components/ui/AppIcon';
import { useSpace } from '../hooks/useSpace';

const quickActions = [
  {
    to: '/activities',
    icon: 'activities' as const,
    label: 'Add an activity',
    detail: 'Save something to do now, plan later, or mark complete.',
  },
  {
    to: '/places',
    icon: 'places' as const,
    label: 'Save a place',
    detail: 'Keep restaurants, cafés, attractions, and other spots together.',
  },
  {
    to: '/recipes',
    icon: 'recipes' as const,
    label: 'Save a recipe',
    detail: 'Build a list of things you want to cook or try.',
  },
  {
    to: '/settings',
    icon: 'settings' as const,
    label: 'Manage spaces',
    detail: 'Switch spaces and see who belongs to the active one.',
  },
];

export function DashboardPage() {
  const { workspace } = useSpace();

  if (!workspace) return null;

  const { currentMember, activeSpace, counts } = workspace;
  const firstName =
    currentMember.profile.first_name || currentMember.profile.display_name;

  return (
    <div className="page-stack dashboard-page">
      <section className="hero-card dashboard-hero">
        <p className="hero-card__eyebrow">Hi {firstName}</p>
        <h2>{activeSpace.name}</h2>
        <p>
          One place for the things you want to do, visit, cook, and remember.
        </p>
      </section>

      <section className="summary-card dashboard-summary" aria-label="Active space summary">
        <div>
          <strong>{counts.activities}</strong>
          <span>Activities</span>
        </div>
        <div>
          <strong>{counts.savedPlaces}</strong>
          <span>Places</span>
        </div>
        <div>
          <strong>{counts.recipes}</strong>
          <span>Recipes</span>
        </div>
      </section>

      <section aria-labelledby="quick-actions-title">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Quick add</p>
            <h2 id="quick-actions-title">What are you planning?</h2>
          </div>
        </div>

        <div className="quick-action-grid">
          {quickActions.map((action) => (
            <Link className="quick-action-card" to={action.to} key={action.to}>
              <span className="quick-action-card__icon" aria-hidden="true">
                <AppIcon name={action.icon} />
              </span>
              <span>
                <strong>{action.label}</strong>
                <small>{action.detail}</small>
              </span>
              <span className="quick-action-card__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <InstallAppCard />
    </div>
  );
}
