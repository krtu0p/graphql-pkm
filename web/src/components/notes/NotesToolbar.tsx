import type { NoteSortOption } from '../../lib/utils/noteFilters';
import { Input } from '../common/Input';
import type { NoteLayoutView } from './NoteList';

export interface NotesToolbarProps {
  searchQuery: string;
  sortBy: NoteSortOption;
  viewMode: NoteLayoutView;
  onSearchQueryChange: (query: string) => void;
  onSortChange: (sortBy: NoteSortOption) => void;
  onViewModeChange: (viewMode: NoteLayoutView) => void;
}

export function NotesToolbar({
  searchQuery,
  sortBy,
  viewMode,
  onSearchQueryChange,
  onSortChange,
  onViewModeChange,
}: NotesToolbarProps) {
  return (
    <div className="library-toolbar" role="region" aria-label="Filter and sort notes">
      <div className="library-search-box">
        <Input
          id="library-search-input"
          label="Filter notes"
          hideLabel
          type="search"
          value={searchQuery}
          placeholder="Filter notes by title, content, or tag…"
          onChange={(event) => onSearchQueryChange(event.target.value)}
          startIcon={
            <svg
              width="15"
              height="15"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <circle cx="9" cy="9" r="5" />
              <path strokeLinecap="round" d="m13 13 3.5 3.5" />
            </svg>
          }
          endAction={
            searchQuery ? (
              <button
                type="button"
                className="icon-btn"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search query"
              >
                Clear
              </button>
            ) : undefined
          }
        />
      </div>

      <div className="library-controls">
        <div className="sort-control">
          <label htmlFor="notes-sort-select" className="sort-label">
            Sort
          </label>
          <select
            id="notes-sort-select"
            className="select-input"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value as NoteSortOption)}
          >
            <option value="updated-desc">Recently updated</option>
            <option value="updated-asc">Oldest updated</option>
            <option value="created-desc">Recently created</option>
            <option value="title-asc">Title (A–Z)</option>
          </select>
        </div>

        <div className="view-toggle" role="group" aria-label="Note layout view">
          <button
            type="button"
            className={`icon-btn ${viewMode === 'list' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('list')}
            aria-pressed={viewMode === 'list'}
          >
            List
          </button>
          <button
            type="button"
            className={`icon-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('grid')}
            aria-pressed={viewMode === 'grid'}
          >
            Grid
          </button>
        </div>
      </div>
    </div>
  );
}
