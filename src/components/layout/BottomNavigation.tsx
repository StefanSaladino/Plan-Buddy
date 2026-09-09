import { NavLink } from 'react-router-dom';
import { AppIcon } from '../ui/AppIcon';

const navigationItems = [
  { to: '/', label: 'Home', icon: 'home' as const, end: true },
  { to: '/activities', label: 'Activities', icon: 'activities' as const },
  { to: '/places', label: 'Places', icon: 'places' as const },
  { to: '/recipes', label: 'Recipes', icon: 'recipes' as const },
  { to: '/settings', label: 'Settings', icon: 'settings' as const },
];

export function BottomNavigation() {
  return (
    <nav className="bottom-navigation" aria-label="Primary navigation">
      {navigationItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `bottom-navigation__link${isActive ? ' is-active' : ''}`
          }
        >
          <AppIcon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
