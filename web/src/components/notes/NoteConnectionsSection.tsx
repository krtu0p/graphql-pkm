import { useEffect, useState, type FormEvent } from 'react';
import type { EnrichmentState } from '../../hooks/useNotesWorkspace';
import { useRelationshipCheck } from '../../hooks/useRelationshipCheck';
import type { Backlink, Link, Note } from '../../lib/graphql/types';
import type { AiStatus } from '../../lib/utils/aiStatus';
import { Button } from '../common/Button';
import { RelationshipAnalysisCard } from '../search/RelationshipAnalysisCard';
import { NoteAiInsightsCard } from './NoteAiInsightsCard';

export interface NoteConnectionsSectionProps {
  currentNote: Note;
  allNotes: Note[];
  backlinks: Backlink[];
  enrichment: EnrichmentState;
  aiStatus: AiStatus;
  isLinking: boolean;
  linkError: string | null;
  onSelectNote: (noteId: string) => void;
  onCreateLink: (targetNoteId: string, description: string) => Promise<void>;
  onRemoveLink: (linkId: string) => Promise<void>;
  onRefreshMetadata: () => void;
  onRetryEnrichment?: () => void;
  onOpenSettings: () => void;
}

export function NoteConnectionsSection({
  currentNote,
  allNotes,
  backlinks,
  enrichment,
  aiStatus,
  isLinking,
  linkError,
  onSelectNote,
  onCreateLink,
  onRemoveLink,
  onRefreshMetadata,
  onRetryEnrichment,
  onOpenSettings,
}: NoteConnectionsSectionProps) {
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [linkDescription, setLinkDescription] = useState('');

  const {
    comparedLabel,
    analysis,
    isChecking,
    errorMessage: relationshipError,
    checkPair,
    retryLastCheck,
    clearResult,
  } = useRelationshipCheck();

  useEffect(() => {
    setSelectedTargetId('');
    setLinkDescription('');
    clearResult();
  }, [currentNote.id, clearResult]);

  const noteMap = new Map<string, Note>();
  for (const n of allNotes) {
    noteMap.set(n.id, n);
  }

  const linkedTargetIds = new Set(currentNote.links.map((l) => l.targetNoteId));
  const linkableNotes = allNotes.filter(
    (n) => n.id !== currentNote.id && !linkedTargetIds.has(n.id),
  );
  const canCheckRelationship = aiStatus !== 'off';

  const handleAddLink = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTargetId || isLinking) return;
    await onCreateLink(selectedTargetId, linkDescription);
    setSelectedTargetId('');
    setLinkDescription('');
  };

  const handleCheckNote = (targetId: string, targetTitle: string) => {
    void checkPair(currentNote.id, targetId, `Relationship with ${targetTitle}`);
  };

  const renderOutgoingLink = (link: Link) => {
    const target = noteMap.get(link.targetNoteId);
    const targetTitle = target?.title || `Note ${link.targetNoteId.slice(0, 8)}`;

    return (
      <li key={link.id} className="connection-list-item">
        <div className="connection-item-main">
          <button
            type="button"
            className="connection-note-link"
            onClick={() => onSelectNote(link.targetNoteId)}
          >
            {targetTitle}
          </button>
          {link.description && (
            <span className="connection-description">{link.description}</span>
          )}
        </div>
        <div className="connection-item-actions">
          {canCheckRelationship && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => handleCheckNote(link.targetNoteId, targetTitle)}
              disabled={isChecking}
              aria-label={`Check AI relationship with ${targetTitle}`}
            >
              Check AI
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => void onRemoveLink(link.id)}
            disabled={isLinking}
            aria-label={`Remove link to ${targetTitle}`}
          >
            Unlink
          </button>
        </div>
      </li>
    );
  };

  const selectedCandidate = selectedTargetId ? noteMap.get(selectedTargetId) : null;
  const selectedCandidateTitle = selectedCandidate?.title || 'Selected Note';

  return (
    <aside className="editor-insights-section" aria-label="Note AI insights and links">
      <div className="editor-insights-grid">
        <NoteAiInsightsCard
          currentNote={currentNote}
          enrichment={enrichment}
          aiStatus={aiStatus}
          onRefreshMetadata={onRefreshMetadata}
          onRetryEnrichment={onRetryEnrichment}
          onOpenSettings={onOpenSettings}
        />

        <section className="insight-box" aria-labelledby="editor-links-heading">
          <h2 id="editor-links-heading" className="context-section-heading">
            Linked Notes ({currentNote.links.length})
          </h2>

          {currentNote.links.length > 0 ? (
            <ul className="connection-list">
              {currentNote.links.map(renderOutgoingLink)}
            </ul>
          ) : (
            <p className="insight-placeholder-text">
              No outgoing links from this note yet.
            </p>
          )}

          <form className="link-create-form" onSubmit={(e) => void handleAddLink(e)}>
            <label htmlFor="link-target-select" className="sr-only">
              Select a note to link
            </label>
            <select
              id="link-target-select"
              className="select-input"
              value={selectedTargetId}
              onChange={(event) => setSelectedTargetId(event.target.value)}
              disabled={isLinking || linkableNotes.length === 0}
            >
              <option value="">
                {linkableNotes.length === 0
                  ? 'No additional notes available to link'
                  : 'Link to another note…'}
              </option>
              {linkableNotes.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.title || 'Untitled Note'}
                </option>
              ))}
            </select>

            {selectedTargetId && (
              <div className="link-create-details">
                <label htmlFor="link-description-input" className="sr-only">
                  Optional link relationship description
                </label>
                <input
                  id="link-description-input"
                  type="text"
                  className="text-input"
                  placeholder="Optional relationship note (e.g., expands on)…"
                  value={linkDescription}
                  onChange={(event) => setLinkDescription(event.target.value)}
                  disabled={isLinking}
                />
                <div className="link-create-actions">
                  <Button type="submit" variant="secondary" disabled={isLinking}>
                    {isLinking ? 'Linking…' : 'Add Link'}
                  </Button>
                  {canCheckRelationship && (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isChecking}
                      onClick={() =>
                        handleCheckNote(selectedTargetId, selectedCandidateTitle)
                      }
                    >
                      {isChecking ? 'Checking…' : 'Check Relationship'}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </form>

          {linkError && (
            <p className="inline-error-text" role="alert">
              {linkError}
            </p>
          )}

          <RelationshipAnalysisCard
            title={comparedLabel ?? 'AI Relationship Analysis'}
            analysis={analysis}
            isChecking={isChecking}
            errorMessage={relationshipError}
            onRetry={() => void retryLastCheck()}
            onDismiss={clearResult}
            onOpenSettings={onOpenSettings}
          />

          <div className="backlinks-subsection">
            <h3 className="context-section-heading">
              Backlinks ({backlinks.length})
            </h3>
            {backlinks.length > 0 ? (
              <ul className="connection-list">
                {backlinks.map((bl) => {
                  const sourceTitle = bl.sourceNote.title || 'Untitled Note';
                  return (
                    <li key={bl.id} className="connection-list-item">
                      <div className="connection-item-main">
                        <button
                          type="button"
                          className="connection-note-link"
                          onClick={() => onSelectNote(bl.sourceNote.id)}
                        >
                          {sourceTitle}
                        </button>
                        {bl.description && (
                          <span className="connection-description">{bl.description}</span>
                        )}
                      </div>
                      {canCheckRelationship && (
                        <div className="connection-item-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => handleCheckNote(bl.sourceNote.id, sourceTitle)}
                            disabled={isChecking}
                            aria-label={`Check AI relationship with ${sourceTitle}`}
                          >
                            Check AI
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="insight-placeholder-text">
                No other notes reference this note yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}
