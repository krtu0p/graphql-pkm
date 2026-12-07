import { useEffect, useMemo, useState } from 'react';
import {
  fetchNoteBacklinks,
  fetchNoteLinks,
  type Backlink,
  type Link,
  type Note,
} from '../lib/graphql';
import {
  buildKnowledgeGraphLayout,
  buildRealGraphEdges,
} from '../lib/utils/graphLayout';

export function useKnowledgeGraph(notes: Note[], activeNoteId: string | null) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showConnectedOnly, setShowConnectedOnly] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [linksByNoteId, setLinksByNoteId] = useState<Record<string, Link[]>>({});
  const [backlinksByNoteId, setBacklinksByNoteId] = useState<
    Record<string, Backlink[]>
  >({});
  const [isLoadingConnections, setIsLoadingConnections] = useState(false);

  const selectedNodeId = useMemo(() => {
    if (activeNoteId && notes.some((n) => n.id === activeNoteId)) {
      return activeNoteId;
    }
    return notes[0]?.id ?? null;
  }, [activeNoteId, notes]);

  useEffect(() => {
    if (!selectedNodeId) return;
    const controller = new AbortController();
    setIsLoadingConnections(true);

    Promise.all([
      fetchNoteLinks(selectedNodeId, controller.signal),
      fetchNoteBacklinks(selectedNodeId, controller.signal),
    ])
      .then(([freshLinks, freshBacklinks]) => {
        setLinksByNoteId((prev) => ({ ...prev, [selectedNodeId]: freshLinks }));
        setBacklinksByNoteId((prev) => ({
          ...prev,
          [selectedNodeId]: freshBacklinks,
        }));
      })
      .catch(() => {
        // Fall back to note's embedded links/backlinks if query fails
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingConnections(false);
        }
      });

    return () => controller.abort();
  }, [selectedNodeId]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const allRealEdges = useMemo(
    () => buildRealGraphEdges(notes, linksByNoteId, backlinksByNoteId),
    [notes, linksByNoteId, backlinksByNoteId],
  );

  const connectedNoteIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const edge of allRealEdges) {
      set.add(edge.sourceId);
      set.add(edge.targetId);
    }
    return set;
  }, [allRealEdges]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (showConnectedOnly && !connectedNoteIdSet.has(note.id)) {
        return false;
      }
      if (selectedTag && !note.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      const inTitle = note.title.toLowerCase().includes(q);
      const inContent = note.content.toLowerCase().includes(q);
      const inTags = note.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inContent || inTags;
    });
  }, [notes, searchQuery, selectedTag, showConnectedOnly, connectedNoteIdSet]);

  const visibleEdges = useMemo(() => {
    const visibleIds = new Set(filteredNotes.map((n) => n.id));
    return allRealEdges.filter(
      (edge) => visibleIds.has(edge.sourceId) && visibleIds.has(edge.targetId),
    );
  }, [allRealEdges, filteredNotes]);

  const graphData = useMemo(
    () => buildKnowledgeGraphLayout(filteredNotes, visibleEdges),
    [filteredNotes, visibleEdges],
  );

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNodeId) ?? null,
    [notes, selectedNodeId],
  );

  const outgoingForSelected = useMemo(() => {
    if (!selectedNote) return [];
    return linksByNoteId[selectedNote.id] ?? selectedNote.links;
  }, [selectedNote, linksByNoteId]);

  const backlinksForSelected = useMemo<Backlink[]>(() => {
    if (!selectedNote) return [];
    const fetched = backlinksByNoteId[selectedNote.id];
    if (fetched) return fetched;
    const noteMap = new Map(notes.map((n) => [n.id, n]));
    return selectedNote.backlinks.map((bl) => {
      const source = noteMap.get(bl.sourceNoteId);
      return {
        id: bl.id,
        description: bl.description,
        createdAt: bl.createdAt,
        sourceNote: {
          id: bl.sourceNoteId,
          title: source?.title ?? 'Linked Note',
          updatedAt: source?.updatedAt ?? bl.createdAt,
        },
      };
    });
  }, [selectedNote, backlinksByNoteId, notes]);

  const adjustZoom = (delta: number) => {
    setZoom((prev) =>
      Math.max(0.5, Math.min(2.25, Number((prev + delta).toFixed(2)))),
    );
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedTag(null);
    setShowConnectedOnly(false);
  };

  return {
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    showConnectedOnly,
    toggleConnectedOnly: () => setShowConnectedOnly((prev) => !prev),
    zoom,
    pan,
    setPan,
    adjustZoom,
    resetView,
    resetFilters,
    availableTags,
    selectedNodeId,
    selectedNote,
    graphData,
    outgoingForSelected,
    backlinksForSelected,
    isLoadingConnections,
  };
}
