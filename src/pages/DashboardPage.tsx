import { Link } from 'react-router-dom';
import { InstallAppCard } from '../components/pwa/InstallAppCard';
import { AppIcon } from '../components/ui/AppIcon';
import { useSpace } from '../hooks/useSpace';

const quickActions = [
  {
    to: '/activities',
    icon: 'ideas' as const,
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
    detail: 'Build a shared list of things you want to cook or try.',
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
    <div className="page-stack">
      <section className="hero-card">
        <p className="hero-card__eyebrow">Hi {firstName}</p>
        <h2>{activeSpace.name} is ready.</h2>
        <p>
          Keep activities, places, recipes, and future plans organized in one
          space.
        </p>
      </section>

      <section aria-labelledby="quick-actions-title">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Start here</p>
            <h2 id="quick-actions-title">What do you want to save?</h2>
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

      <section className="summary-card" aria-label="Active space summary">
        <div>
          <strong>{counts.activities}</strong>
          <span>Activities</span>
        </div>
        <div>
          <strong>{counts.savedPlaces}</strong>
          <span>Saved places</span>
        </div>
        <div>
          <strong>{counts.recipes}</strong>
          <span>Recipes</span>
        </div>
      </section>
    </div>
  );
}
