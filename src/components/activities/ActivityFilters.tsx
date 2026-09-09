import type { ActivityFilter } from '../../types/activity';

interface ActivityFiltersProps {
  activeFilter: ActivityFilter;
  counts: Record<ActivityFilter, number>;
  onChange: (filter: ActivityFilter) => void;
}

const filters: Array<{ value: ActivityFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'saved', label: 'Saved' },
  { value: 'planned', label: 'Planned' },
  { value: 'done', label: 'Done' },
  { value: 'favorites', label: 'Favourites' },
  { value: 'indoor', label: 'Indoor' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'food', label: 'Food' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'travel', label: 'Travel' },
  { value: 'sports', label: 'Sports' },
  { value: 'other', label: 'Other' },
];

export function ActivityFilters({
  activeFilter,
  counts,
  onChange,
}: ActivityFiltersProps) {
  return (
    <div className="filter-row" aria-label="Filter activities">
      {filters.map((filter) => (
        <button
          className={`filter-chip${
            activeFilter === filter.value ? ' is-active' : ''
          }`}
          type="button"
          key={filter.value}
          aria-pressed={activeFilter === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
          <span className="filter-chip__count">{counts[filter.value]}</span>
        </button>
      ))}
    </div>
  );
}
