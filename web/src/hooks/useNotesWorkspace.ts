import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createNote,
  deleteNote,
  fetchNoteBacklinks,
  fetchNoteById,
  fetchNotes,
  linkNotes,
  retryNoteEnrichment,
  unlinkNotes,
  updateNote,
  type Backlink,
  type Note,
} from '../lib/graphql';
import {
  hasFreshEnrichment,
  hasNoteEnrichmentMetadata,
  type AiStatus,
} from '../lib/utils/aiStatus';
import { clearDraftBackup } from '../lib/utils/draftStorage';
import type { EditorDraftPayload } from '../pages/EditorPage';

export interface EnrichmentState {
  isPolling: boolean;
  hasTimedOut: boolean;
  lastPolledAt: number | null;
  retryError?: string | null;
}

const INITIAL_ENRICHMENT_STATE: EnrichmentState = {
  isPolling: false,
  hasTimedOut: false,
  lastPolledAt: null,
  retryError: null,
};

// Backend NoteService debounces enrichment by 15s; include an early 4s check
// for quick environments, then check right after the 15s window and back off.
const ENRICHMENT_POLL_DELAYS_MS = [4000, 12500, 7500, 10000, 15000];
const IMMEDIATE_ENRICHMENT_POLL_DELAYS_MS = [1500, 3000, 5000, 8000, 12000];
const ENRICHMENT_STEADY_INTERVAL_MS = 15000;
const ENRICHMENT_MAX_ELAPSED_MS = 95000;

export function useNotesWorkspace(aiStatus: AiStatus) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [backlinks, setBacklinks] = useState<Backlink[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [enrichment, setEnrichment] = useState<EnrichmentState>(
    INITIAL_ENRICHMENT_STATE,
  );
  const [isLinking, setIsLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [notePendingDelete, setNotePendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const notesRef = useRef<Note[]>(notes);
  notesRef.current = notes;

  const enrichTimersRef = useRef<number[]>([]);
  const pollStateRef = useRef({
    attempt: 0,
    totalElapsed: 0,
    isActive: false,
    noteId: null as string | null,
    baselineUpdatedAt: null as string | null,
    baselineHadMetadata: false,
    abortController: null as AbortController | null,
  });

  const clearEnrichTimers = useCallback(() => {
    for (const timer of enrichTimersRef.current) {
      window.clearTimeout(timer);
    }
    enrichTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearEnrichTimers();
  }, [clearEnrichTimers]);

  const loadNotes = useCallback(async (signal?: AbortSignal) => {
    setIsLoadingNotes(true);
    setNotesError(null);
    try {
      const list = await fetchNotes(signal);
      setNotes(list);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setNotesError(
        err instanceof Error ? err.message : 'Unable to load notes from /query.',
      );
    } finally {
      setIsLoadingNotes(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadNotes(controller.signal);
    return () => controller.abort();
  }, [loadNotes]);

  const refreshActiveNoteDetails = useCallback(
    async (noteId: string, signal?: AbortSignal) => {
      try {
        const [freshNote, freshBacklinks] = await Promise.all([
          fetchNoteById(noteId, signal),
          fetchNoteBacklinks(noteId, signal),
        ]);
        if (signal?.aborted) return null;
        setBacklinks(freshBacklinks);
        if (freshNote) {
          setNotes((prev) => {
            const exists = prev.some((item) => item.id === freshNote.id);
            if (!exists) return [freshNote, ...prev];
            return prev.map((item) => (item.id === freshNote.id ? freshNote : item));
          });
          if (hasNoteEnrichmentMetadata(freshNote) || freshNote.enrichmentError) {
            setEnrichment((prev) =>
              prev.hasTimedOut || prev.retryError
                ? { ...prev, hasTimedOut: false, retryError: null }
                : prev,
            );
          }
        }
        return freshNote;
      } catch {
        return null;
      }
    },
    [],
  );

  const stopEnrichmentPoll = useCallback(() => {
    clearEnrichTimers();
    pollStateRef.current.abortController?.abort();
    pollStateRef.current = {
      attempt: 0,
      totalElapsed: 0,
      isActive: false,
      noteId: null,
      baselineUpdatedAt: null,
      baselineHadMetadata: false,
      abortController: null,
    };
    setEnrichment((prev) => (prev.isPolling ? { ...prev, isPolling: false } : prev));
  }, [clearEnrichTimers]);

  useEffect(() => {
    setLinkError(null);
    if (!activeNoteId) {
      stopEnrichmentPoll();
      setBacklinks([]);
      setEnrichment(INITIAL_ENRICHMENT_STATE);
      return;
    }
    if (pollStateRef.current.noteId && pollStateRef.current.noteId !== activeNoteId) {
      stopEnrichmentPoll();
      setEnrichment(INITIAL_ENRICHMENT_STATE);
    }
    const controller = new AbortController();
    fetchNoteBacklinks(activeNoteId, controller.signal)
      .then((items) => setBacklinks(items))
      .catch(() => {
        // Ignore transient backlink fetch errors on switch
      });
    return () => controller.abort();
  }, [activeNoteId, stopEnrichmentPoll]);

  const scheduleEnrichmentPoll = useCallback(
    (
      noteId: string,
      baselineUpdatedAt: string | null,
      baselineHadMetadata: boolean,
      options?: { immediate?: boolean },
    ) => {
      // Reset any in-flight poll (including for the same note on a newer save,
      // because each save resets the backend's 15s enrichment debounce timer).
      stopEnrichmentPoll();

      if (aiStatus !== 'on') {
        setEnrichment(INITIAL_ENRICHMENT_STATE);
        return;
      }

      const delays = options?.immediate
        ? IMMEDIATE_ENRICHMENT_POLL_DELAYS_MS
        : ENRICHMENT_POLL_DELAYS_MS;

      const controller = new AbortController();
      pollStateRef.current = {
        attempt: 0,
        totalElapsed: 0,
        isActive: true,
        noteId,
        baselineUpdatedAt,
        baselineHadMetadata,
        abortController: controller,
      };

      setEnrichment({
        isPolling: true,
        hasTimedOut: false,
        lastPolledAt: Date.now(),
        retryError: null,
      });

      const scheduleNext = (delay: number) => {
        const current = pollStateRef.current;
        if (
          !current.isActive ||
          current.noteId !== noteId ||
          controller.signal.aborted
        ) {
          return;
        }

        if (current.totalElapsed + delay > ENRICHMENT_MAX_ELAPSED_MS) {
          pollStateRef.current.isActive = false;
          setEnrichment((prev) => ({
            ...prev,
            isPolling: false,
            hasTimedOut: true,
          }));
          return;
        }

        const timerId = window.setTimeout(async () => {
          const active = pollStateRef.current;
          if (
            !active.isActive ||
            active.noteId !== noteId ||
            controller.signal.aborted
          ) {
            return;
          }

          const updated = await refreshActiveNoteDetails(noteId, controller.signal);
          if (
            !pollStateRef.current.isActive ||
            pollStateRef.current.noteId !== noteId ||
            controller.signal.aborted
          ) {
            return;
          }

          pollStateRef.current.totalElapsed += delay;

          if (
            updated?.enrichmentError ||
            hasFreshEnrichment(
              updated,
              active.baselineUpdatedAt,
              active.baselineHadMetadata,
            )
          ) {
            pollStateRef.current.isActive = false;
            setEnrichment({
              isPolling: false,
              hasTimedOut: false,
              lastPolledAt: Date.now(),
              retryError: null,
            });
            return;
          }

          const nextAttempt = pollStateRef.current.attempt + 1;
          pollStateRef.current.attempt = nextAttempt;
          const nextDelay =
            nextAttempt < delays.length
              ? delays[nextAttempt]
              : ENRICHMENT_STEADY_INTERVAL_MS;
          scheduleNext(nextDelay);
        }, delay);

        enrichTimersRef.current.push(timerId);
      };

      scheduleNext(delays[0]);
    },
    [aiStatus, refreshActiveNoteDetails, stopEnrichmentPoll],
  );

  const retryEnrichment = useCallback(
    async (noteId: string) => {
      setEnrichment((prev) => ({
        ...prev,
        hasTimedOut: false,
        retryError: null,
      }));
      try {
        const refreshed = await retryNoteEnrichment(noteId);
        setNotes((prev) => {
          const exists = prev.some((item) => item.id === refreshed.id);
          if (!exists) return [refreshed, ...prev];
          return prev.map((item) => (item.id === refreshed.id ? refreshed : item));
        });
        scheduleEnrichmentPoll(
          refreshed.id,
          refreshed.updatedAt,
          hasNoteEnrichmentMetadata(refreshed),
          { immediate: true },
        );
      } catch (err) {
        setEnrichment((prev) => ({
          ...prev,
          isPolling: false,
          retryError:
            err instanceof Error
              ? err.message
              : 'Unable to retry AI metadata generation.',
        }));
      }
    },
    [scheduleEnrichmentPoll],
  );

  useEffect(() => {
    if (aiStatus !== 'on') {
      stopEnrichmentPoll();
    }
  }, [aiStatus, stopEnrichmentPoll]);

  const saveNote = useCallback(
    async (noteId: string | null, draft: EditorDraftPayload): Promise<Note> => {
      if (!noteId) {
        const created = await createNote({
          title: draft.title,
          content: draft.content,
          tags: draft.tags,
        });
        setNotes((prev) => [created, ...prev.filter((n) => n.id !== created.id)]);
        setActiveNoteId(created.id);
        const createdHasMetadata = hasNoteEnrichmentMetadata(created);
        if (!createdHasMetadata) {
          scheduleEnrichmentPoll(created.id, created.updatedAt, false);
        }
        return created;
      }

      const previousNote = notesRef.current.find((item) => item.id === noteId) ?? null;
      const didBodyOrTitleChange =
        !previousNote ||
        previousNote.title.trim() !== draft.title.trim() ||
        previousNote.content.trim() !== draft.content.trim();

      const updated = await updateNote(noteId, {
        title: draft.title,
        content: draft.content,
        tags: draft.tags,
      });
      setNotes((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );

      const updatedHasMetadata = hasNoteEnrichmentMetadata(updated);
      if (didBodyOrTitleChange || !updatedHasMetadata) {
        scheduleEnrichmentPoll(updated.id, updated.updatedAt, updatedHasMetadata);
      }
      return updated;
    },
    [scheduleEnrichmentPoll],
  );

  const confirmDeleteNote = useCallback(async (): Promise<boolean> => {
    if (!notePendingDelete) return false;
    setIsDeleting(true);
    setDeleteError(null);
    const targetId = notePendingDelete.id;
    try {
      const deleted = await deleteNote(targetId);
      if (!deleted) {
        throw new Error('Server did not confirm note deletion.');
      }
      clearDraftBackup(targetId);
      setNotes((prev) => prev.filter((n) => n.id !== targetId));
      if (activeNoteId === targetId) {
        stopEnrichmentPoll();
        setActiveNoteId(null);
        setBacklinks([]);
      }
      setNotePendingDelete(null);
      return true;
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete note.',
      );
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, [notePendingDelete, activeNoteId, stopEnrichmentPoll]);

  const handleCreateLink = useCallback(
    async (targetNoteId: string, description: string) => {
      if (!activeNoteId) return;
      setIsLinking(true);
      setLinkError(null);
      try {
        await linkNotes(activeNoteId, targetNoteId, description);
        await refreshActiveNoteDetails(activeNoteId);
      } catch (err) {
        setLinkError(
          err instanceof Error ? err.message : 'Unable to link notes.',
        );
      } finally {
        setIsLinking(false);
      }
    },
    [activeNoteId, refreshActiveNoteDetails],
  );

  const handleRemoveLink = useCallback(
    async (linkId: string) => {
      if (!activeNoteId) return;
      setIsLinking(true);
      setLinkError(null);
      try {
        await unlinkNotes(linkId);
        await refreshActiveNoteDetails(activeNoteId);
      } catch (err) {
        setLinkError(
          err instanceof Error ? err.message : 'Unable to remove link.',
        );
      } finally {
        setIsLinking(false);
      }
    },
    [activeNoteId, refreshActiveNoteDetails],
  );

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  return {
    notes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    backlinks,
    isLoadingNotes,
    notesError,
    enrichment,
    stopEnrichmentPoll,
    isLinking,
    linkError,
    notePendingDelete,
    setNotePendingDelete,
    isDeleting,
    deleteError,
    setDeleteError,
    loadNotes,
    saveNote,
    confirmDeleteNote,
    handleCreateLink,
    handleRemoveLink,
    refreshActiveNoteDetails,
    retryEnrichment,
  };
}
