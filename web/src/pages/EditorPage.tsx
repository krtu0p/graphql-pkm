import { useEffect, useRef } from 'react';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { NoteConnectionsSection } from '../components/notes/NoteConnectionsSection';
import { NoteEditor } from '../components/notes/NoteEditor';
import { NoteMetadata } from '../components/notes/NoteMetadata';
import { NoteTitle } from '../components/notes/NoteTitle';
import { TagInput } from '../components/notes/TagInput';
import type { AiStatus } from '../hooks/useAiSettings';
import {
  AUTOSAVE_DELAY_MS,
  useNoteEditorDraft,
} from '../hooks/useNoteEditorDraft';
import type { EnrichmentState } from '../hooks/useNotesWorkspace';
import type { Backlink, Note } from '../lib/graphql/types';
import type { EditorDraftPayload } from '../lib/utils/noteDraft';

export { AUTOSAVE_DELAY_MS, type EditorDraftPayload };

export interface EditorPageProps {
  note: Note | null;
  allNotes: Note[];
  backlinks: Backlink[];
  enrichment: EnrichmentState;
  aiStatus: AiStatus;
  isLinking: boolean;
  linkError: string | null;
  onSaveNote: (
    noteId: string | null,
    payload: EditorDraftPayload,
  ) => Promise<Note>;
  onRequestDeleteNote: (note: Note) => void;
  onSelectNote: (noteId: string) => void;
  onBackToNotes: () => void;
  onCreateLink: (targetNoteId: string, description: string) => Promise<void>;
  onRemoveLink: (linkId: string) => Promise<void>;
  onRefreshMetadata: () => void;
  onRetryEnrichment?: () => void;
  onOpenSettings: () => void;
}

export function EditorPage({
  note,
  allNotes,
  backlinks,
  enrichment,
  aiStatus,
  isLinking,
  linkError,
  onSaveNote,
  onRequestDeleteNote,
  onSelectNote,
  onBackToNotes,
  onCreateLink,
  onRemoveLink,
  onRefreshMetadata,
  onRetryEnrichment,
  onOpenSettings,
}: EditorPageProps) {
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    title,
    content,
    tags,
    saveState,
    saveError,
    restoredDraftNotice,
    wordCount,
    handleTitleChange,
    handleContentChange,
    handleTagsChange,
    handleManualSave,
    discardRestoredDraft,
  } = useNoteEditorDraft(note, onSaveNote);

  useEffect(() => {
    const handleGlobalSaveShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleManualSave();
      }
    };
    window.addEventListener('keydown', handleGlobalSaveShortcut);
    return () => window.removeEventListener('keydown', handleGlobalSaveShortcut);
  }, [handleManualSave]);

  return (
    <article className="editor-page" aria-label="Note Editor">
      <div className="editor-top-bar">
        <button
          type="button"
          className="icon-btn"
          onClick={onBackToNotes}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 4.5 7 10l5.5 5.5" />
          </svg>
          <span>All Notes</span>
        </button>

        <div className="editor-top-actions">
          {note && (
            <Button
              variant="secondary"
              onClick={() => onRequestDeleteNote(note)}
            >
              Delete
            </Button>
          )}
          <Button
            variant="primary"
            onClick={handleManualSave}
            disabled={saveState === 'saving' || !title.trim()}
          >
            {saveState === 'saving' ? 'Saving…' : 'Save Note'}
          </Button>
        </div>
      </div>

      {restoredDraftNotice && (
        <div className="draft-restore-banner" role="status">
          <span>Restored unsaved local draft from your browser.</span>
          {note && (
            <button
              type="button"
              className="icon-btn"
              onClick={discardRestoredDraft}
            >
              Discard local draft
            </button>
          )}
        </div>
      )}

      {saveError && (
        <ErrorState
          title="Could not save note"
          message={saveError}
          onRetry={handleManualSave}
        />
      )}

      <div className="editor-writing-column">
        <NoteTitle
          value={title}
          onChange={handleTitleChange}
          onEnterKey={() => bodyTextareaRef.current?.focus()}
        />

        <NoteMetadata
          updatedAt={note?.updatedAt ?? null}
          createdAt={note?.createdAt ?? null}
          saveState={saveState}
          saveErrorMessage={saveError}
          wordCount={wordCount}
        />

        <TagInput tags={tags} onChange={handleTagsChange} />

        <NoteEditor
          content={content}
          onChange={handleContentChange}
          textareaRef={bodyTextareaRef}
        />

        {note && (
          <NoteConnectionsSection
            currentNote={note}
            allNotes={allNotes}
            backlinks={backlinks}
            enrichment={enrichment}
            aiStatus={aiStatus}
            isLinking={isLinking}
            linkError={linkError}
            onSelectNote={onSelectNote}
            onCreateLink={onCreateLink}
            onRemoveLink={onRemoveLink}
            onRefreshMetadata={onRefreshMetadata}
            onRetryEnrichment={onRetryEnrichment}
            onOpenSettings={onOpenSettings}
          />
        )}
      </div>
    </article>
  );
}
