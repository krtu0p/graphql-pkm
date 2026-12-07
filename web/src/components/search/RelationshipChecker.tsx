import type { FormEvent } from 'react';
import { useRelationshipCheck } from '../../hooks/useRelationshipCheck';
import type { Note } from '../../lib/graphql/types';
import { Button } from '../common/Button';
import { ErrorState } from '../common/ErrorState';

export interface RelationshipCheckerProps {
  notes: Note[];
  isAiDisabled: boolean;
  onDetectedAiUnavailable: (reason: string) => void;
}

export function RelationshipChecker({
  notes,
  isAiDisabled,
  onDetectedAiUnavailable,
}: RelationshipCheckerProps) {
  const {
    noteIdA,
    setNoteIdA,
    noteIdB,
    setNoteIdB,
    analysis,
    isChecking,
    errorMessage,
    checkRelationship,
  } = useRelationshipCheck(onDetectedAiUnavailable);

  if (isAiDisabled || notes.length < 2) {
    return null;
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void checkRelationship();
  };

  return (
    <section
      className="relationship-checker-panel"
      aria-labelledby="relationship-checker-heading"
    >
      <div className="relationship-checker-header">
        <h2 id="relationship-checker-heading" className="context-section-heading">
          Compare Note Relationship
        </h2>
        <p className="page-description">
          Select any two notes to inspect their conceptual relationship using AI.
        </p>
      </div>

      <form className="relationship-form" onSubmit={handleSubmit}>
        <div className="relationship-select-group">
          <label htmlFor="rel-note-a" className="input-label">
            First Note
          </label>
          <select
            id="rel-note-a"
            className="select-input"
            value={noteIdA}
            onChange={(e) => setNoteIdA(e.target.value)}
            disabled={isChecking}
          >
            <option value="">Select first note…</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title || 'Untitled Note'}
              </option>
            ))}
          </select>
        </div>

        <div className="relationship-select-group">
          <label htmlFor="rel-note-b" className="input-label">
            Second Note
          </label>
          <select
            id="rel-note-b"
            className="select-input"
            value={noteIdB}
            onChange={(e) => setNoteIdB(e.target.value)}
            disabled={isChecking}
          >
            <option value="">Select second note…</option>
            {notes
              .filter((n) => n.id !== noteIdA)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title || 'Untitled Note'}
                </option>
              ))}
          </select>
        </div>

        <div className="relationship-submit-wrap">
          <Button
            type="submit"
            variant="secondary"
            disabled={isChecking || !noteIdA || !noteIdB || noteIdA === noteIdB}
          >
            {isChecking ? 'Analyzing…' : 'Check Relationship'}
          </Button>
        </div>
      </form>

      {errorMessage && (
        <ErrorState
          title="Relationship check failed"
          message={errorMessage}
          onRetry={() => void checkRelationship()}
        />
      )}

      {analysis && (
        <div
          className="relationship-result-card"
          role="region"
          aria-label="Relationship analysis"
        >
          <span className="context-section-heading">AI Relationship Analysis</span>
          <p className="smart-explanation-body">{analysis}</p>
        </div>
      )}
    </section>
  );
}
