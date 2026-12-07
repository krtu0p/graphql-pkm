import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Backlink, Note } from '../../graphql/types';
import {
  buildKnowledgeGraphLayout,
  buildRealGraphEdges,
  GRAPH_CANVAS_HEIGHT,
  GRAPH_CANVAS_WIDTH,
} from '../graphLayout';
import { findRelatedNotes } from '../relatedNotes';

function makeNote(partial: Partial<Note> & { id: string }): Note {
  return {
    id: partial.id,
    title: partial.title ?? 'Note',
    content: partial.content ?? '',
    tags: partial.tags ?? [],
    createdAt: partial.createdAt ?? '2026-06-01T00:00:00Z',
    updatedAt: partial.updatedAt ?? '2026-06-01T00:00:00Z',
    summary: partial.summary ?? null,
    keyConcepts: partial.keyConcepts ?? [],
    enrichmentError: partial.enrichmentError ?? null,
    links: partial.links ?? [],
    backlinks: partial.backlinks ?? [],
  };
}

describe('Knowledge graph edges, layout, and related notes', () => {
  it('deduplicates real links, rejects self-links and missing nodes, and keeps canvas bounds', () => {
    const notes: Note[] = [
      makeNote({
        id: 'a',
        title: 'Note A',
        links: [
          {
            id: 'l1',
            sourceNoteId: 'a',
            targetNoteId: 'b',
            description: null,
            createdAt: '2026-06-01T00:00:00Z',
          },
          {
            id: 'self',
            sourceNoteId: 'a',
            targetNoteId: 'a',
            description: 'invalid self link',
            createdAt: '2026-06-01T00:00:00Z',
          },
          {
            id: 'ghost',
            sourceNoteId: 'a',
            targetNoteId: 'missing',
            description: null,
            createdAt: '2026-06-01T00:00:00Z',
          },
        ],
      }),
      makeNote({ id: 'b', title: 'Note B' }),
      makeNote({ id: 'c', title: 'Note C' }),
    ];

    const extraBacklinks: Record<string, Backlink[]> = {
      b: [
        {
          id: 'l1',
          description: 'builds upon',
          createdAt: '2026-06-01T00:00:00Z',
          sourceNote: {
            id: 'a',
            title: 'Note A',
            updatedAt: '2026-06-01T00:00:00Z',
          },
        },
      ],
    };

    const edges = buildRealGraphEdges(notes, undefined, extraBacklinks);
    assert.equal(edges.length, 1);
    assert.equal(edges[0].sourceId, 'a');
    assert.equal(edges[0].targetId, 'b');
    assert.equal(edges[0].description, 'builds upon');

    const layout = buildKnowledgeGraphLayout(notes, edges);
    assert.equal(layout.nodes.length, 3);
    for (const node of layout.nodes) {
      assert.ok(node.x >= 0 && node.x <= GRAPH_CANVAS_WIDTH);
      assert.ok(node.y >= 0 && node.y <= GRAPH_CANVAS_HEIGHT);
    }
  });

  it('finds unlinked related notes by shared tags and key concepts', () => {
    const active = makeNote({
      id: 'active',
      title: 'Active Note',
      tags: ['sqlite', 'local-first'],
      keyConcepts: ['vector embeddings', 'offline sync'],
      links: [
        {
          id: 'l1',
          sourceNoteId: 'active',
          targetNoteId: 'linked',
          description: null,
          createdAt: '2026-06-01T00:00:00Z',
        },
      ],
    });

    const linked = makeNote({
      id: 'linked',
      title: 'Already Linked',
      tags: ['sqlite', 'local-first'],
      keyConcepts: ['vector embeddings'],
    });

    const backlinked = makeNote({
      id: 'backlinked',
      title: 'Already Backlinked',
      tags: ['sqlite'],
    });

    const strongMatch = makeNote({
      id: 'strong',
      title: 'Strong Match',
      tags: ['sqlite'],
      keyConcepts: ['Vector Embeddings'],
      updatedAt: '2026-06-05T00:00:00Z',
    });

    const tagMatch = makeNote({
      id: 'tag-only',
      title: 'Tag Match',
      tags: ['local-first'],
      updatedAt: '2026-06-04T00:00:00Z',
    });

    const unrelated = makeNote({
      id: 'unrelated',
      title: 'Unrelated',
      tags: ['cooking'],
    });

    const backlinks: Backlink[] = [
      {
        id: 'bl1',
        description: null,
        createdAt: '2026-06-01T00:00:00Z',
        sourceNote: {
          id: 'backlinked',
          title: 'Already Backlinked',
          updatedAt: '2026-06-01T00:00:00Z',
        },
      },
    ];

    const related = findRelatedNotes(
      active,
      [active, linked, backlinked, strongMatch, tagMatch, unrelated],
      backlinks,
    );

    assert.deepEqual(
      related.map((r) => r.note.id),
      ['strong', 'tag-only'],
    );
    assert.ok(related[0].reason.includes('#sqlite'));
    assert.ok(related[0].reason.includes('vector embeddings'));
  });
});
