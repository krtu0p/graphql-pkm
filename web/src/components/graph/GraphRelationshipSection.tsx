import { useState, type FormEvent } from 'react';
import type { Note } from '../../lib/graphql/types';
import type { AiStatus } from '../../lib/utils/aiStatus';
import { Button } from '../common/Button';
import { RelationshipAnalysisCard } from '../search/RelationshipAnalysisCard';

export interface GraphRelationshipSectionProps {
  selectedNote: Note;
  allNotes: Note[];
  aiStatus: AiStatus;
  comparedLabel: string | null;
  analysis: string | null;
  isChecking: boolean;
  errorMessage: string | null;
  onCheckPair: (targetId: string, targetTitle: string) => void;
  onRetry: () => void;
  onDismiss: () => void;
  onOpenSettings?: () => void;
}

export function GraphRelationshipSection({
  selectedNote,
  allNotes,
  aiStatus,
  comparedLabel,
  analysis,
  isChecking,
  errorMessage,
  onCheckPair,
  onRetry,
  onDismiss,
  onOpenSettings,
}: GraphRelationshipSectionProps) {
  const [targetId, setTargetId] = useState('');
  const otherNotes = allNotes.filter((n) => n.id !== selectedNote.id);

  if (aiStatus === 'off' || otherNotes.length === 0) {
    return null;
  }

  const targetNote = otherNotes.find((n) => n.id === targetId);
  const targetTitle = targetNote?.title || 'Selected Note';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!targetId || isChecking) return;
    onCheckPair(targetId, targetTitle);
  };

  return (
    <div className="graph-relationship-section">
      <h3 className="context-section-heading">AI Relationship Check</h3>
      <form className="graph-relationship-form" onSubmit={handleSubmit}>
        <label htmlFor="graph-relationship-select" className="sr-only">
          Compare selected note with another note
        </label>
        <select
          id="graph-relationship-select"
          className="select-input"
          value={targetId}
          onChange={(event) => setTargetId(event.target.value)}
          disabled={isChecking}
        >
          <option value="">Compare with another note…</option>
          {otherNotes.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.title || 'Untitled Note'}
            </option>
          ))}
        </select>
        <Button
          type="submit"
          variant="secondary"
          disabled={!targetId || isChecking}
        >
          {isChecking ? 'Analyzing…' : 'Check Relationship'}
        </Button>
      </form>

      <RelationshipAnalysisCard
        title={comparedLabel ?? 'AI Relationship Analysis'}
        analysis={analysis}
        isChecking={isChecking}
        errorMessage={errorMessage}
        onRetry={onRetry}
        onDismiss={onDismiss}
        onOpenSettings={onOpenSettings}
      />
    </div>
  );
}
