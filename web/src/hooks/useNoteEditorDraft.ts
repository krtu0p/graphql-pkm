import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EditorSaveState } from '../components/notes/NoteMetadata';
import type { Note } from '../lib/graphql/types';
import {
  clearDraftBackup,
  loadDraftBackup,
  saveDraftBackup,
} from '../lib/utils/draftStorage';
import {
  areTagsEqual,
  isDraftUnchanged,
  type EditorDraftPayload,
} from '../lib/utils/noteDraft';

export const AUTOSAVE_DELAY_MS = 2000;

interface SaveOptions {
  /** Manual saves always send, mirroring the pre-skip behavior. */
  force?: boolean;
}

export function useNoteEditorDraft(
  note: Note | null,
  onSaveNote: (noteId: string | null, payload: EditorDraftPayload) => Promise<Note>,
) {
  const noteId = note?.id ?? null;

  const [title, setTitle] = useState<string>(() => note?.title ?? '');
  const [content, setContent] = useState<string>(() => note?.content ?? '');
  const [tags, setTags] = useState<string[]>(() => note?.tags ?? []);
  const [saveState, setSaveState] = useState<EditorSaveState>(
    note ? 'saved' : 'new',
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [restoredDraftNotice, setRestoredDraftNotice] = useState(false);

  const currentNoteIdRef = useRef<string | null>(noteId);
  const revisionRef = useRef(0);
  const savedRevisionRef = useRef(0);
  const isSavingRef = useRef(false);
  const queuedSaveRef = useRef(false);
  const lastSavedSnapshotRef = useRef<EditorDraftPayload | null>(null);

  const latestDraftRef = useRef<EditorDraftPayload>({
    title: note?.title ?? '',
    content: note?.content ?? '',
    tags: note?.tags ?? [],
  });
  latestDraftRef.current = { title, content, tags };

  useEffect(() => {
    currentNoteIdRef.current = noteId;
    revisionRef.current = 0;
    savedRevisionRef.current = 0;
    setSaveError(null);

    const backup = loadDraftBackup(noteId);
    const serverUpdatedMs = note?.updatedAt ? new Date(note.updatedAt).getTime() : 0;
    const hasNewerBackup =
      backup &&
      backup.savedAt > serverUpdatedMs &&
      (backup.title !== (note?.title ?? '') ||
        backup.content !== (note?.content ?? '') ||
        !areTagsEqual(backup.tags, note?.tags ?? []));

    lastSavedSnapshotRef.current = {
      title: note?.title ?? '',
      content: note?.content ?? '',
      tags: note?.tags ?? [],
    };

    if (hasNewerBackup && backup) {
      setTitle(backup.title);
      setContent(backup.content);
      setTags(backup.tags);
      revisionRef.current = 1;
      setSaveState('unsaved');
      setRestoredDraftNotice(true);
    } else {
      setTitle(note?.title ?? '');
      setContent(note?.content ?? '');
      setTags(note?.tags ?? []);
      setSaveState(note ? 'saved' : 'new');
      setRestoredDraftNotice(false);
    }
    // Reset editor state only when switching to a different note ID
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  const performSave = useCallback(
    async (options?: SaveOptions) => {
      const draft = latestDraftRef.current;
      const targetRevision = revisionRef.current;

      if (!draft.title.trim()) {
        return;
      }

      if (isSavingRef.current) {
        queuedSaveRef.current = true;
        return;
      }

      if (
        !options?.force &&
        lastSavedSnapshotRef.current &&
        isDraftUnchanged(draft, lastSavedSnapshotRef.current)
      ) {
        setSaveState('saved');
        setSaveError(null);
        savedRevisionRef.current = Math.max(
          savedRevisionRef.current,
          targetRevision,
        );
        clearDraftBackup(currentNoteIdRef.current);
        setRestoredDraftNotice(false);
        return;
      }

      isSavingRef.current = true;
      setSaveState('saving');
      setSaveError(null);

      try {
        const savedNote = await onSaveNote(currentNoteIdRef.current, draft);
        clearDraftBackup(currentNoteIdRef.current);
        clearDraftBackup(savedNote.id);
        currentNoteIdRef.current = savedNote.id;
        savedRevisionRef.current = Math.max(
          savedRevisionRef.current,
          targetRevision,
        );
        lastSavedSnapshotRef.current = {
          title: savedNote.title,
          content: savedNote.content,
          tags: savedNote.tags,
        };
        setRestoredDraftNotice(false);

        if (revisionRef.current > targetRevision) {
          setSaveState('unsaved');
          queuedSaveRef.current = true;
        } else {
          setSaveState('saved');
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to save note changes.';
        setSaveError(message);
        setSaveState('error');
        lastSavedSnapshotRef.current = null;
      } finally {
        isSavingRef.current = false;
        if (queuedSaveRef.current) {
          queuedSaveRef.current = false;
          if (revisionRef.current > savedRevisionRef.current) {
            void performSave();
          }
        }
      }
    },
    [onSaveNote],
  );

  useEffect(() => {
    if (revisionRef.current <= savedRevisionRef.current) {
      return;
    }
    if (!title.trim()) {
      return;
    }

    const timer = window.setTimeout(() => {
      void performSave();
    }, AUTOSAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [title, content, tags, performSave]);

  const markDirtyAndBackup = (nextDraft: EditorDraftPayload) => {
    revisionRef.current += 1;
    setSaveState('unsaved');
    saveDraftBackup({
      noteId: currentNoteIdRef.current,
      title: nextDraft.title,
      content: nextDraft.content,
      tags: nextDraft.tags,
      savedAt: Date.now(),
    });
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    markDirtyAndBackup({ title: nextTitle, content, tags });
  };

  const handleContentChange = (nextContent: string) => {
    setContent(nextContent);
    markDirtyAndBackup({ title, content: nextContent, tags });
  };

  const handleTagsChange = (nextTags: string[]) => {
    setTags(nextTags);
    markDirtyAndBackup({ title, content, tags: nextTags });
  };

  const handleManualSave = useCallback(() => {
    if (!latestDraftRef.current.title.trim()) {
      setSaveError('Please enter a title before saving your note.');
      setSaveState('error');
      return;
    }
    if (isSavingRef.current) {
      return;
    }
    revisionRef.current = Math.max(
      revisionRef.current,
      savedRevisionRef.current + 1,
    );
    void performSave({ force: true });
  }, [performSave]);

  const discardRestoredDraft = () => {
    if (!note) return;
    clearDraftBackup(note.id);
    setTitle(note.title);
    setContent(note.content);
    setTags(note.tags);
    revisionRef.current = savedRevisionRef.current;
    setSaveState('saved');
    setRestoredDraftNotice(false);
  };

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [content]);

  return {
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
  };
}
