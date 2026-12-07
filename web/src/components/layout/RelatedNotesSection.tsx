import type { RelatedNoteMatch } from '../../lib/utils/relatedNotes';

export interface RelatedNotesSectionProps {
  relatedNotes: RelatedNoteMatch[];
  isLinking?: boolean;
  onSelectNote?: (noteId: string) => void;
  onCreateLink?: (targetNoteId: string, description: string) => Promise<void>;
}

export function RelatedNotesSection({
  relatedNotes,
  isLinking = false,
  onSelectNote,
  onCreateLink,
}: RelatedNotesSectionProps) {
  return (
    <section className="context-section" aria-labelledby="ctx-related-heading">
      <h2 id="ctx-related-heading" className="context-section-heading">
        Related Notes ({relatedNotes.length})
      </h2>
      <div className="context-card">
        {relatedNotes.length > 0 ? (
          <ul className="context-link-list">
            {relatedNotes.map(({ note, reason }) => {
              const title = note.title || 'Untitled Note';
              return (
                <li key={note.id} className="context-link-item">
                  <div className="context-link-main">
                    <button
                      type="button"
                      className="connection-note-link"
                      onClick={() => onSelectNote?.(note.id)}
                    >
                      {title}
                    </button>
                    {reason && (
                      <span className="connection-description">{reason}</span>
                    )}
                  </div>
                  {onCreateLink && (
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={isLinking}
                      onClick={() => void onCreateLink(note.id, reason)}
                      aria-label={`Link ${title} to active note`}
                      title="Create link to this note"
                    >
                      Link
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <span>
            No additional notes share tags or key concepts with this note yet.
          </span>
        )}
      </div>
    </section>
  );
}
