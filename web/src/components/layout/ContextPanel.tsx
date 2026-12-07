import { useMemo } from 'react';
import type { EnrichmentState } from '../../hooks/useNotesWorkspace';
import type { Backlink, Note } from '../../lib/graphql/types';
import type { AiStatus } from '../../lib/utils/aiStatus';
import { findRelatedNotes } from '../../lib/utils/relatedNotes';
import { AiEnrichmentError } from '../notes/AiEnrichmentError';
import { AiEnrichmentStatus } from '../notes/AiEnrichmentStatus';
import { RelatedNotesSection } from './RelatedNotesSection';

export interface ContextPanelProps {
  isOpen: boolean;
  activeNote: Note | null;
  allNotes: Note[];
  backlinks: Backlink[];
  enrichment?: EnrichmentState;
  aiStatus?: AiStatus;
  isLinking?: boolean;
  onClose: () => void;
  onToggle?: () => void;
  onSelectNote?: (noteId: string) => void;
  onCreateLink?: (targetNoteId: string, description: string) => Promise<void>;
  onRemoveLink?: (linkId: string) => Promise<void>;
  onRefreshMetadata?: () => void;
  onRetryEnrichment?: () => void;
  onOpenSettings?: () => void;
}

const DEFAULT_ENRICHMENT: EnrichmentState = {
  isPolling: false,
  hasTimedOut: false,
  lastPolledAt: null,
};

export function ContextPanel({
  isOpen,
  activeNote,
  allNotes,
  backlinks,
  enrichment = DEFAULT_ENRICHMENT,
  aiStatus = 'unavailable',
  isLinking = false,
  onClose,
  onToggle,
  onSelectNote,
  onCreateLink,
  onRemoveLink,
  onRefreshMetadata,
  onRetryEnrichment,
  onOpenSettings,
}: ContextPanelProps) {
  const noteById = useMemo(
    () => new Map(allNotes.map((n) => [n.id, n])),
    [allNotes],
  );

  const relatedNotes = useMemo(
    () => findRelatedNotes(activeNote, allNotes, backlinks, 5),
    [activeNote, allNotes, backlinks],
  );

  const connectionCount =
    (activeNote?.links.length ?? 0) + backlinks.length;
  const activeEnrichmentError =
    activeNote && !enrichment.isPolling
      ? (enrichment.retryError ?? activeNote.enrichmentError)
      : null;
  const showErrorInContextConcepts = Boolean(
    activeEnrichmentError &&
      activeNote?.summary &&
      activeNote.keyConcepts.length === 0,
  );
  const handleRefreshContext =
    activeEnrichmentError && onRetryEnrichment
      ? onRetryEnrichment
      : onRefreshMetadata;

  return (
    <>
      <div
        className={`context-panel-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="note-context-panel"
        className={`context-panel ${isOpen ? 'is-open' : 'is-collapsed'}`}
        aria-label="Note Context Panel"
      >
        <div className="context-panel-header">
          <button
            type="button"
            className="context-mobile-accordion-trigger"
            onClick={onToggle ?? onClose}
            aria-expanded={isOpen}
            aria-controls="note-context-panel-body"
          >
            <span className="context-panel-title">
              Context &amp; Connections
              {activeNote && connectionCount > 0 ? ` (${connectionCount})` : ''}
            </span>
            <span className="context-mobile-chevron" aria-hidden="true">
              {isOpen ? 'Hide' : 'Show'}
            </span>
          </button>

          <span className="context-panel-title context-desktop-title">
            Context &amp; Connections
          </span>

          <div className="context-panel-header-actions">
            {activeNote && handleRefreshContext && isOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={handleRefreshContext}
                aria-label="Refresh note context"
                title="Refresh AI summary and links"
              >
                Refresh
              </button>
            )}
            <button
              type="button"
              className="icon-btn context-close-btn"
              onClick={onClose}
              aria-label="Collapse context panel"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path strokeLinecap="round" d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          </div>
        </div>

        {isOpen && (
          <div id="note-context-panel-body" className="context-panel-body">
            {!activeNote ? (
              <div className="context-card">
                Select or open a note to inspect its AI-generated summary, key concepts, bidirectional links, and related notes.
              </div>
            ) : (
              <>
                <section className="context-section" aria-labelledby="ctx-active-note-heading">
                  <h2 id="ctx-active-note-heading" className="context-section-heading">
                    Active Note
                  </h2>
                  <div className="context-card">
                    <strong className="context-note-title">
                      {activeNote.title || 'Untitled Note'}
                    </strong>
                  </div>
                </section>

                <section className="context-section" aria-labelledby="ctx-summary-heading">
                  <h2 id="ctx-summary-heading" className="context-section-heading">
                    AI Summary
                  </h2>
                  <div className="context-card">
                    {activeEnrichmentError && !showErrorInContextConcepts && (
                      <AiEnrichmentError
                        message={activeEnrichmentError}
                        onRetry={onRetryEnrichment}
                        onOpenSettings={onOpenSettings}
                      />
                    )}
                    {activeNote.summary ? (
                      <p className="context-summary-text">{activeNote.summary}</p>
                    ) : (
                      !activeEnrichmentError && (
                        <AiEnrichmentStatus
                          kind="summary"
                          enrichment={enrichment}
                          aiStatus={aiStatus}
                          onRefreshMetadata={onRefreshMetadata}
                          onOpenSettings={onOpenSettings}
                        />
                      )
                    )}
                  </div>
                </section>

                <section className="context-section" aria-labelledby="ctx-concepts-heading">
                  <h2 id="ctx-concepts-heading" className="context-section-heading">
                    Key Concepts
                  </h2>
                  <div className="context-card">
                    {activeNote.keyConcepts.length > 0 ? (
                      <div className="context-tag-wrap">
                        {activeNote.keyConcepts.map((concept) => (
                          <span key={concept} className="tag-pill">
                            {concept}
                          </span>
                        ))}
                      </div>
                    ) : showErrorInContextConcepts && activeEnrichmentError ? (
                      <AiEnrichmentError
                        message={activeEnrichmentError}
                        onRetry={onRetryEnrichment}
                        onOpenSettings={onOpenSettings}
                      />
                    ) : activeEnrichmentError ? (
                      <span className="insight-placeholder-text">
                        Key concepts unavailable while AI generation has an error.
                      </span>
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
                </section>

                <section className="context-section" aria-labelledby="ctx-links-heading">
                  <h2 id="ctx-links-heading" className="context-section-heading">
                    Linked Notes ({activeNote.links.length})
                  </h2>
                  <div className="context-card">
                    {activeNote.links.length > 0 ? (
                      <ul className="context-link-list">
                        {activeNote.links.map((link) => {
                          const target = noteById.get(link.targetNoteId);
                          const title =
                            target?.title || `Note ${link.targetNoteId.slice(0, 8)}`;
                          return (
                            <li key={link.id} className="context-link-item">
                              <div className="context-link-main">
                                <button
                                  type="button"
                                  className="connection-note-link"
                                  onClick={() => onSelectNote?.(link.targetNoteId)}
                                >
                                  {title}
                                </button>
                                {link.description && (
                                  <span className="connection-description">
                                    {link.description}
                                  </span>
                                )}
                              </div>
                              {onRemoveLink && (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  disabled={isLinking}
                                  onClick={() => void onRemoveLink(link.id)}
                                  aria-label={`Unlink ${title}`}
                                >
                                  ×
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <span>No outgoing links from this note.</span>
                    )}
                  </div>
                </section>

                <section className="context-section" aria-labelledby="ctx-backlinks-heading">
                  <h2 id="ctx-backlinks-heading" className="context-section-heading">
                    Backlinks ({backlinks.length})
                  </h2>
                  <div className="context-card">
                    {backlinks.length > 0 ? (
                      <ul className="context-link-list">
                        {backlinks.map((bl) => (
                          <li key={bl.id} className="context-link-item">
                            <div className="context-link-main">
                              <button
                                type="button"
                                className="connection-note-link"
                                onClick={() => onSelectNote?.(bl.sourceNote.id)}
                              >
                                {bl.sourceNote.title || 'Untitled Note'}
                              </button>
                              {bl.description && (
                                <span className="connection-description">
                                  {bl.description}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span>No notes reference this note yet.</span>
                    )}
                  </div>
                </section>

                <RelatedNotesSection
                  relatedNotes={relatedNotes}
                  isLinking={isLinking}
                  onSelectNote={onSelectNote}
                  onCreateLink={onCreateLink}
                />
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
