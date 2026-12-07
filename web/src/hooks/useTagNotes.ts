import { useEffect, useMemo, useState } from 'react';
import { fetchNotesByTag, type Note } from '../lib/graphql';
import { summarizeNoteTags, type TagSummary } from '../lib/utils/noteFilters';

export function useTagNotes(notes: Note[], selectedTag: string | null) {
  const [tagFilterQuery, setTagFilterQuery] = useState('');
  const [taggedNotes, setTaggedNotes] = useState<Note[]>([]);
  const [isLoadingTagNotes, setIsLoadingTagNotes] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  const [reloadCounter, setReloadCounter] = useState(0);

  const tagSummaries = useMemo<TagSummary[]>(
    () => summarizeNoteTags(notes),
    [notes],
  );

  const filteredTagSummaries = useMemo(() => {
    const q = tagFilterQuery.trim().toLowerCase();
    if (!q) return tagSummaries;
    return tagSummaries.filter((item) => item.tag.toLowerCase().includes(q));
  }, [tagSummaries, tagFilterQuery]);

  const activeTag = selectedTag;

  useEffect(() => {
    if (!activeTag) {
      setTaggedNotes([]);
      setTagError(null);
      setIsLoadingTagNotes(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingTagNotes(true);
    setTagError(null);

    fetchNotesByTag(activeTag, controller.signal)
      .then((results) => {
        setTaggedNotes(results);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setTagError(
          err instanceof Error
            ? err.message
            : `Failed to fetch notes for tag #${activeTag}.`,
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingTagNotes(false);
        }
      });

    return () => controller.abort();
  }, [activeTag, notes, reloadCounter]);

  const retryLoadTag = () => setReloadCounter((count) => count + 1);

  return {
    tagFilterQuery,
    setTagFilterQuery,
    tagSummaries,
    filteredTagSummaries,
    activeTag,
    taggedNotes,
    isLoadingTagNotes,
    tagError,
    retryLoadTag,
  };
}
