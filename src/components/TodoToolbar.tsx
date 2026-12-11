import type { Ref } from 'react';
import type { FilterMode } from '../types/todo';
import { formatRemainingCount } from '../utils/pluralize';

interface TodoToolbarProps {
  filter: FilterMode;
  filterGroupRef: Ref<HTMLDivElement>;
  counts: {
    all: number;
    active: number;
    completed: number;
  };
  onFilterChange: (filter: FilterMode) => void;
  onClearCompleted: () => void;
}

const FILTER_OPTIONS: { value: FilterMode; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'active', label: 'Активные' },
  { value: 'completed', label: 'Выполненные' },
];

export function TodoToolbar({
  filter,
  filterGroupRef,
  counts,
  onFilterChange,
  onClearCompleted,
}: TodoToolbarProps) {
  return (
    <div className="todo-toolbar">
      <div ref={filterGroupRef} className="filter-group" role="group" aria-label="Фильтр задач">
        {FILTER_OPTIONS.map((option) => {
          const isActive = filter === option.value;
          const count = counts[option.value];
          return (
            <button
              key={option.value}
              type="button"
              className={isActive ? 'filter-btn filter-btn-active' : 'filter-btn'}
              aria-pressed={isActive}
              onClick={() => onFilterChange(option.value)}
            >
              <span>{option.label}</span>
              <span className="filter-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="toolbar-meta">
        <span className="remaining-count" aria-live="polite">
          {formatRemainingCount(counts.active)}
        </span>
        {counts.completed > 0 && (
          <button
            type="button"
            className="btn-link-danger"
            onClick={onClearCompleted}
          >
            Удалить выполненные
          </button>
        )}
      </div>
    </div>
  );
}
