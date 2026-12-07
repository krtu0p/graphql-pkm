import type { EnrichmentState } from '../../hooks/useNotesWorkspace';
import type { Note } from '../../lib/graphql/types';
import type { AiStatus } from '../../lib/utils/aiStatus';
import { AiEnrichmentError } from './AiEnrichmentError';
import { AiEnrichmentStatus } from './AiEnrichmentStatus';

export interface NoteAiInsightsCardProps {
  currentNote: Note;
  enrichment: EnrichmentState;
  aiStatus: AiStatus;
  onRefreshMetadata: () => void;
  onRetryEnrichment?: () => void;
  onOpenSettings: () => void;
}

export function NoteAiInsightsCard({
  currentNote,
  enrichment,
  aiStatus,
  onRefreshMetadata,
  onRetryEnrichment,
  onOpenSettings,
}: NoteAiInsightsCardProps) {
  const hasExistingMetadata = Boolean(
    currentNote.summary || currentNote.keyConcepts.length > 0,
  );
  const enrichmentError = !enrichment.isPolling
    ? (enrichment.retryError ?? currentNote.enrichmentError)
    : null;
  const showErrorInConcepts = Boolean(
    enrichmentError && currentNote.summary && currentNote.keyConcepts.length === 0,
  );
  const handleRefreshClick =
    enrichmentError && onRetryEnrichment ? onRetryEnrichment : onRefreshMetadata;

  return (
    <section className="insight-box" aria-labelledby="editor-ai-summary-heading">
      <div className="insight-box-header">
        <h2 id="editor-ai-summary-heading" className="context-section-heading">
          AI Summary &amp; Key Concepts
        </h2>
        <div className="insight-box-header-actions">
          {enrichment.isPolling && hasExistingMetadata && (
            <span className="enrichment-updating-hint" aria-live="polite">
              Updating…
            </span>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={handleRefreshClick}
            aria-label="Refresh AI summary and concepts"
          >
            Refresh
          </button>
        </div>
      </div>

      {enrichmentError && !showErrorInConcepts && (
        <AiEnrichmentError
          message={enrichmentError}
          onRetry={onRetryEnrichment}
          onOpenSettings={onOpenSettings}
        />
      )}

      {currentNote.summary ? (
        <p className="insight-summary-text">{currentNote.summary}</p>
      ) : (
        !enrichmentError && (
          <AiEnrichmentStatus
            kind="summary"
            enrichment={enrichment}
            aiStatus={aiStatus}
            onRefreshMetadata={onRefreshMetadata}
            onOpenSettings={onOpenSettings}
          />
        )
      )}

      {(currentNote.keyConcepts.length > 0 || !enrichmentError || showErrorInConcepts) && (
        <div className="insight-concepts-block">
          <span className="insight-sub-label">Key Concepts</span>
          {currentNote.keyConcepts.length > 0 ? (
            <ul className="concept-list" aria-label="Key concepts">
              {currentNote.keyConcepts.map((concept) => (
                <li key={concept} className="tag-pill">
                  {concept}
                </li>
              ))}
            </ul>
          ) : showErrorInConcepts && enrichmentError ? (
            <AiEnrichmentError
              message={enrichmentError}
              onRetry={onRetryEnrichment}
              onOpenSettings={onOpenSettings}
            />
          ) : (
            <AiEnrichmentStatus
              kind="concepts"
              enrichment={enrichment}
              aiStatus={aiStatus}
              onRefreshMetadata={onRefreshMetadata}
              onOpenSettings={onOpenSettings}
            />
          )}
        </div>
      )}
    </section>
  );
}
