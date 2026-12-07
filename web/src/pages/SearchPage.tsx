import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { RelationshipChecker } from '../components/search/RelationshipChecker';
import { SearchBar } from '../components/search/SearchBar';
import { SearchFilters } from '../components/search/SearchFilters';
import { SearchResults } from '../components/search/SearchResults';
import { SmartSearchResults } from '../components/search/SmartSearchResults';
import type { AiSearchController } from '../hooks/useAiSearch';
import type { AiStatus } from '../hooks/useAiSettings';
import type { Note } from '../lib/graphql/types';

export interface SearchPageProps {
  notes: Note[];
  activeNoteId: string | null;
  aiStatus: AiStatus;
  aiSearch: AiSearchController;
  onSelectNote: (noteId: string) => void;
  onSelectTag: (tag: string) => void;
  onCreateNote: () => void;
  onOpenSettings: () => void;
}

export function SearchPage({
  notes,
  activeNoteId,
  aiStatus,
  aiSearch,
  onSelectNote,
  onSelectTag,
  onCreateNote,
  onOpenSettings,
}: SearchPageProps) {
  const {
    mode,
    query,
    setQuery,
    submittedQuery,
    hasSearched,
    isLoading,
    errorMessage,
    isAiUnavailable,
    isAiModeDisabled,
    aiFallbackMessage,
    keywordResults,
    rankedResults,
    smartResponse,
    runSearch,
    handleModeChange,
    markAiUnavailable,
    retryAiModes,
  } = aiSearch;

  const isAiOffInSettings = aiStatus === 'off';

  return (
    <section className="search-page" aria-labelledby="search-page-heading">
      <div className="page-header">
        <div>
          <h1 id="search-page-heading" className="page-title">
            AI Search
          </h1>
          <p className="page-description">
            Search across your library using smart synthesis, hybrid ranking, semantic similarity, or keyword matching.
          </p>
        </div>

        <Button variant="primary" onClick={onCreateNote}>
          New Note
        </Button>
      </div>

      <div className="search-controls-surface">
        <SearchBar
          query={query}
          isLoading={isLoading}
          onQueryChange={setQuery}
          onSubmit={() => void runSearch(query, mode)}
          onClear={() => {
            setQuery('');
            void runSearch('', mode);
          }}
        />

        <SearchFilters
          activeMode={mode}
          isAiUnavailable={isAiModeDisabled}
          onSelectMode={handleModeChange}
        />
      </div>

      {isAiOffInSettings ? (
        <div className="ai-fallback-banner" role="status">
          <div className="ai-fallback-banner-text">
            <strong>AI features are turned off — using Keyword Search.</strong>
            <span>
              Semantic, Hybrid, and Smart Search modes are disabled while AI is turned off in Settings.
            </span>
          </div>
          <Button variant="secondary" onClick={onOpenSettings}>
            Open AI Settings
          </Button>
        </div>
      ) : (
        isAiUnavailable && (
          <div className="ai-fallback-banner" role="status">
            <div className="ai-fallback-banner-text">
              <strong>AI service unavailable — using Keyword Search.</strong>
              <span>
                {aiFallbackMessage ??
                  'Semantic, Hybrid, and Smart Search modes are disabled while the AI provider is unreachable.'}
              </span>
            </div>
            <div className="settings-actions-row">
              <Button variant="secondary" onClick={retryAiModes}>
                Re-enable AI Modes
              </Button>
              <Button variant="secondary" onClick={onOpenSettings}>
                AI Settings
              </Button>
            </div>
          </div>
        )
      )}

      {errorMessage && (
        <ErrorState
          title="Search could not be completed"
          message={errorMessage}
          onRetry={() => void runSearch(query, mode)}
        />
      )}

      {isLoading ? (
        <LoadingState
          label={
            mode === 'smart'
              ? 'Synthesizing notes, explanations, and connections…'
              : 'Searching your knowledge library…'
          }
          count={3}
        />
      ) : !hasSearched ? (
        <EmptyState
          title="Explore your knowledge base"
          description="Enter a question, topic, or keyword above to search across your notes."
        />
      ) : mode === 'smart' && smartResponse ? (
        <SmartSearchResults
          submittedQuery={submittedQuery}
          response={smartResponse}
          activeNoteId={activeNoteId}
          onSelectNote={onSelectNote}
          onSelectTag={onSelectTag}
        />
      ) : (
        <SearchResults
          mode={mode === 'smart' ? 'keyword' : mode}
          submittedQuery={submittedQuery}
          keywordNotes={keywordResults}
          rankedResults={rankedResults}
          activeNoteId={activeNoteId}
          onSelectNote={onSelectNote}
          onSelectTag={onSelectTag}
        />
      )}

      <RelationshipChecker
        notes={notes}
        aiStatus={aiStatus}
        onDetectedAiUnavailable={markAiUnavailable}
        onOpenSettings={onOpenSettings}
      />
    </section>
  );
}
