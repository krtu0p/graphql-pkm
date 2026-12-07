import { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { NoteList, type NoteLayoutView } from '../components/notes/NoteList';
import { NotesToolbar } from '../components/notes/NotesToolbar';
import type { Note } from '../lib/graphql/types';
import { formatRelativeDate } from '../lib/utils/format';
import {
  filterAndSortNotes,
  getRecentNotes,
  summarizeNoteTags,
  type NoteSortOption,
} from '../lib/utils/noteFilters';

export type { NoteSortOption };

export interface NotesPageProps {
  notes: Note[];
  activeNoteId: string | null;
  selectedTag: string | null;
  searchQuery: string;
  isLoading: boolean;
  errorMessage: string | null;
  onSearchQueryChange: (query: string) => void;
  onSelectTag: (tag: string | null) => void;
  onSelectNote: (noteId: string) => void;
  onCreateNote: () => void;
  onRequestDeleteNote: (note: Note) => void;
  onRetry: () => void;
}

export function NotesPage({
  notes,
  activeNoteId,
  selectedTag,
  searchQuery,
  isLoading,
  errorMessage,
  onSearchQueryChange,
  onSelectTag,
  onSelectNote,
  onCreateNote,
  onRequestDeleteNote,
  onRetry,
}: NotesPageProps) {
  const [sortBy, setSortBy] = useState<NoteSortOption>('updated-desc');
  const [viewMode, setViewMode] = useState<NoteLayoutView>('list');

  const allTags = useMemo(() => summarizeNoteTags(notes), [notes]);
  const recentNotes = useMemo(() => getRecentNotes(notes, 3), [notes]);
  const filteredAndSortedNotes = useMemo(
    () => filterAndSortNotes(notes, selectedTag, searchQuery, sortBy),
    [notes, selectedTag, searchQuery, sortBy],
  );

  const hasActiveFilter = Boolean(selectedTag || searchQuery.trim());

  return (
    <section className="notes-page" aria-labelledby="notes-page-heading">
      <div className="page-header">
        <div>
          <h1 id="notes-page-heading" className="page-title">
            All Notes
          </h1>
          <p className="page-description">
            Browse, filter, and organize your personal knowledge library.
          </p>
        </div>

        <Button variant="primary" onClick={onCreateNote}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path strokeLinecap="round" d="M10 4v12M4 10h12" />
          </svg>
          <span>New Note</span>
        </Button>
      </div>

      {errorMessage && (
        <ErrorState
          title="Could not load notes"
          message={errorMessage}
          onRetry={onRetry}
        />
      )}

      {!isLoading && !errorMessage && notes.length > 0 && !hasActiveFilter && (
        <section className="recent-notes-section" aria-labelledby="recent-notes-heading">
          <div className="section-subheader">
            <h2 id="recent-notes-heading" className="section-label">
              Recent Notes
            </h2>
          </div>
          <div className="recent-notes-row">
            {recentNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                className="recent-note-chip"
                onClick={() => onSelectNote(note.id)}
              >
                <span className="recent-note-chip-title">
                  {note.title || 'Untitled Note'}
                </span>
                <span className="recent-note-chip-date">
                  Updated {formatRelativeDate(note.updatedAt)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <NotesToolbar
        searchQuery={searchQuery}
        sortBy={sortBy}
        viewMode={viewMode}
        onSearchQueryChange={onSearchQueryChange}
        onSortChange={setSortBy}
        onViewModeChange={setViewMode}
      />

      {allTags.length > 0 && (
        <div className="tag-filter-bar" role="region" aria-label="Filter by tag">
          <button
            type="button"
            className={`tag-pill tag-pill-interactive ${selectedTag === null ? 'is-selected' : ''}`}
            onClick={() => onSelectTag(null)}
            aria-pressed={selectedTag === null}
          >
            All ({notes.length})
          </button>
          {allTags.map(({ tag, count }) => {
            const isSelected = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                className={`tag-pill tag-pill-interactive ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectTag(isSelected ? null : tag)}
                aria-pressed={isSelected}
              >
                #{tag} ({count})
              </button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading your note library…" count={3} />
      ) : filteredAndSortedNotes.length === 0 ? (
        hasActiveFilter ? (
          <EmptyState
            title="No matching notes"
            description="No notes matched your current search or tag filter."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  onSelectTag(null);
                  onSearchQueryChange('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="Your library is empty"
            description="Begin your personal knowledge base by writing your first note."
            action={
              <Button variant="primary" onClick={onCreateNote}>
                Create Note
              </Button>
            }
          />
        )
      ) : (
        <NoteList
          notes={filteredAndSortedNotes}
          activeNoteId={activeNoteId}
          selectedTag={selectedTag}
          viewMode={viewMode}
          onSelectNote={onSelectNote}
          onSelectTag={(tag) => onSelectTag(selectedTag === tag ? null : tag)}
          onRequestDelete={onRequestDeleteNote}
        />
      )}
    </section>
  );
}
