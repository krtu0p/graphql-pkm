import type { Backlink, Note } from '../graphql/types';

export interface RelatedNoteMatch {
  note: Note;
  sharedTags: string[];
  sharedConcepts: string[];
  score: number;
  reason: string;
}

function buildRelationReason(sharedTags: string[], sharedConcepts: string[]): string {
  const parts: string[] = [];
  if (sharedTags.length > 0) {
    const formatted = sharedTags.slice(0, 3).map((tag) => `#${tag}`).join(', ');
    parts.push(`Shares ${formatted}`);
  }
  if (sharedConcepts.length > 0) {
    const formatted = sharedConcepts.slice(0, 2).join(', ');
    parts.push(
      `${sharedConcepts.length === 1 ? 'Concept' : 'Concepts'}: ${formatted}`,
    );
  }
  return parts.join(' · ');
}

/**
 * Finds unlinked notes in the library that share tags or extracted key concepts
 * with the active note. Never invents relationships.
 */
export function findRelatedNotes(
  activeNote: Note | null,
  allNotes: Note[],
  backlinks: Backlink[] = [],
  limit = 5,
): RelatedNoteMatch[] {
  if (!activeNote || allNotes.length <= 1 || limit <= 0) {
    return [];
  }

  const excludedIds = new Set<string>([activeNote.id]);
  for (const link of activeNote.links) {
    excludedIds.add(link.targetNoteId);
  }
  for (const bl of activeNote.backlinks) {
    excludedIds.add(bl.sourceNoteId);
  }
  for (const bl of backlinks) {
    excludedIds.add(bl.sourceNote.id);
  }

  const activeTagSet = new Set(
    activeNote.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
  );
  const activeConceptMap = new Map<string, string>();
  for (const concept of activeNote.keyConcepts) {
    const clean = concept.trim();
    if (clean) {
      activeConceptMap.set(clean.toLowerCase(), clean);
    }
  }

  if (activeTagSet.size === 0 && activeConceptMap.size === 0) {
    return [];
  }

  const matches: RelatedNoteMatch[] = [];

  for (const candidate of allNotes) {
    if (excludedIds.has(candidate.id)) {
      continue;
    }

    const sharedTags = candidate.tags.filter((tag) =>
      activeTagSet.has(tag.trim().toLowerCase()),
    );

    const sharedConcepts: string[] = [];
    for (const concept of candidate.keyConcepts) {
      const canonical = activeConceptMap.get(concept.trim().toLowerCase());
      if (canonical && !sharedConcepts.includes(canonical)) {
        sharedConcepts.push(canonical);
      }
    }

    const score = sharedTags.length * 2 + sharedConcepts.length * 2;
    if (score === 0) {
      continue;
    }

    matches.push({
      note: candidate,
      sharedTags,
      sharedConcepts,
      score,
      reason: buildRelationReason(sharedTags, sharedConcepts),
    });
  }

  return matches
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return (
        new Date(b.note.updatedAt).getTime() -
        new Date(a.note.updatedAt).getTime()
      );
    })
    .slice(0, limit);
}
