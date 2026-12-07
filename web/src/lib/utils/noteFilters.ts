import type { Note } from '../graphql/types';

export type NoteSortOption =
  | 'updated-desc'
  | 'updated-asc'
  | 'title-asc'
  | 'created-desc';

export interface TagSummary {
  tag: string;
  count: number;
  latestUpdatedAt: string;
}

export function summarizeNoteTags(notes: Note[]): TagSummary[] {
  const map = new Map<string, { count: number; latestUpdatedAt: string }>();
  for (const note of notes) {
    for (const tag of note.tags) {
      const existing = map.get(tag);
      if (!existing) {
        map.set(tag, { count: 1, latestUpdatedAt: note.updatedAt });
      } else {
        const isNewer =
          new Date(note.updatedAt).getTime() >
          new Date(existing.latestUpdatedAt).getTime();
        map.set(tag, {
          count: existing.count + 1,
          latestUpdatedAt: isNewer ? note.updatedAt : existing.latestUpdatedAt,
        });
      }
    }
  }

  return Array.from(map.entries())
    .map(([tag, info]) => ({
      tag,
      count: info.count,
      latestUpdatedAt: info.latestUpdatedAt,
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getRecentNotes(notes: Note[], limit = 3): Note[] {
  if (limit <= 0) return [];
  return [...notes]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .slice(0, limit);
}

export function filterAndSortNotes(
  notes: Note[],
  selectedTag: string | null,
  searchQuery: string,
  sortBy: NoteSortOption,
): Note[] {
  const trimmedQuery = searchQuery.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    if (selectedTag && !note.tags.includes(selectedTag)) {
      return false;
    }
    if (!trimmedQuery) {
      return true;
    }
    const inTitle = note.title.toLowerCase().includes(trimmedQuery);
    const inContent = note.content.toLowerCase().includes(trimmedQuery);
    const inTags = note.tags.some((t) => t.toLowerCase().includes(trimmedQuery));
    const inSummary =
      note.summary?.toLowerCase().includes(trimmedQuery) ?? false;
    return inTitle || inContent || inTags || inSummary;
  });

  return filtered.sort((a, b) => {
    if (sortBy === 'title-asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'updated-asc') {
      return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    }
    if (sortBy === 'created-desc') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}
