import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { GraphControls } from '../components/graph/GraphControls';
import { GraphInspector } from '../components/graph/GraphInspector';
import { KnowledgeGraph } from '../components/graph/KnowledgeGraph';
import { useKnowledgeGraph } from '../hooks/useKnowledgeGraph';
import type { Note } from '../lib/graphql/types';
import type { AiStatus } from '../lib/utils/aiStatus';

export interface GraphPageProps {
  notes: Note[];
  activeNoteId: string | null;
  aiStatus?: AiStatus;
  isLoading: boolean;
  errorMessage: string | null;
  onFocusNote: (noteId: string | null) => void;
  onOpenNote: (noteId: string) => void;
  onSelectTag?: (tag: string) => void;
  onCreateNote: () => void;
  onRetry: () => void;
  onOpenSettings?: () => void;
}

export function GraphPage({
  notes,
  activeNoteId,
  aiStatus = 'on',
  isLoading,
  errorMessage,
  onFocusNote,
  onOpenNote,
  onSelectTag,
  onCreateNote,
  onRetry,
  onOpenSettings,
}: GraphPageProps) {
  const {
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    showConnectedOnly,
    toggleConnectedOnly,
    zoom,
    pan,
    setPan,
    adjustZoom,
    resetView,
    resetFilters,
    availableTags,
    selectedNodeId,
    selectedNote,
    graphData,
    outgoingForSelected,
    backlinksForSelected,
    isLoadingConnections,
  } = useKnowledgeGraph(notes, activeNoteId);

  return (
    <section className="graph-page" aria-labelledby="graph-page-heading">
      <div className="page-header">
        <div>
          <h1 id="graph-page-heading" className="page-title">
            Knowledge Graph
          </h1>
          <p className="page-description">
            Explore real note-linking relationships across your personal library.
          </p>
        </div>

        <Button variant="primary" onClick={onCreateNote}>
          New Note
        </Button>
      </div>

      {errorMessage && (
        <ErrorState
          title="Could not load knowledge graph"
          message={errorMessage}
          onRetry={onRetry}
        />
      )}

      {isLoading ? (
        <LoadingState label="Building knowledge graph from your notes and links…" count={2} />
      ) : notes.length === 0 ? (
        <EmptyState
          title="No notes to visualize yet"
          description="Create notes and link them together to see your knowledge graph take shape."
          action={
            <Button variant="primary" onClick={onCreateNote}>
              Create First Note
            </Button>
          }
        />
      ) : (
        <div className="graph-workspace">
          <GraphControls
            searchQuery={searchQuery}
            selectedTag={selectedTag}
            availableTags={availableTags}
            showConnectedOnly={showConnectedOnly}
            zoom={zoom}
            totalNodes={notes.length}
            visibleNodes={graphData.nodes.length}
            visibleEdges={graphData.edges.length}
            onSearchQueryChange={setSearchQuery}
            onSelectTag={setSelectedTag}
            onToggleConnectedOnly={toggleConnectedOnly}
            onZoomIn={() => adjustZoom(0.15)}
            onZoomOut={() => adjustZoom(-0.15)}
            onResetView={resetView}
          />

          {graphData.nodes.length === 0 ? (
            <EmptyState
              title="No nodes match your graph filters"
              description="Try clearing your search query, tag filter, or connected-only toggle."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Reset Graph Filters
                </Button>
              }
            />
          ) : (
            <KnowledgeGraph
              nodes={graphData.nodes}
              edges={graphData.edges}
              selectedNodeId={selectedNodeId}
              zoom={zoom}
              pan={pan}
              onPanChange={setPan}
              onZoomDelta={adjustZoom}
              onSelectNode={(noteId) => onFocusNote(noteId)}
              onOpenNote={onOpenNote}
            />
          )}

          <GraphInspector
            selectedNote={selectedNote}
            allNotes={notes}
            outgoingLinks={outgoingForSelected}
            incomingBacklinks={backlinksForSelected}
            isLoadingConnections={isLoadingConnections}
            aiStatus={aiStatus}
            onOpenNote={onOpenNote}
            onFocusNode={(noteId) => onFocusNote(noteId)}
            onSelectTag={onSelectTag}
            onOpenSettings={onOpenSettings}
          />
        </div>
      )}
    </section>
  );
}
