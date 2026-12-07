import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  createNote,
  deleteNote,
  fetchAiModels,
  fetchAiSettings,
  fetchCheckRelationship,
  fetchHybridSearch,
  fetchNoteBacklinks,
  fetchNoteById,
  fetchNoteLinks,
  fetchNotes,
  fetchNotesByTag,
  fetchSemanticSearch,
  fetchSmartSearch,
  linkNotes,
  retryNoteEnrichment,
  saveAiSettings,
  searchNotesKeyword,
  unlinkNotes,
  updateNote,
} from '../operations';
import type { AiSettings, Link, Note } from '../types';

const originalFetch = globalThis.fetch;

function createInMemoryGraphQLServer() {
  const notes = new Map<string, Note>();
  const links = new Map<string, Link>();
  let aiSettings: AiSettings = {
    enabled: true,
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.2',
    hasApiKey: false,
    embedBaseUrl: 'http://localhost:11434/v1',
    embedModel: 'nomic-embed-text',
  };
  let seq = 1;

  const hydrateNote = (note: Note): Note => ({
    ...note,
    links: Array.from(links.values()).filter((l) => l.sourceNoteId === note.id),
    backlinks: Array.from(links.values()).filter((l) => l.targetNoteId === note.id),
  });

  const handler: typeof fetch = async (input, init) => {
    assert.equal(String(input), '/query');
    const body = JSON.parse(String(init?.body ?? '{}')) as {
      query: string;
      variables: Record<string, unknown>;
    };
    const { query, variables } = body;
    const now = '2026-11-08T12:00:00Z';

    if (query.includes('mutation CreateNote')) {
      const inp = variables.input as {
        title: string;
        content: string;
        tags?: string[];
      };
      const id = `note-${seq++}`;
      const created: Note = {
        id,
        title: inp.title.trim(),
        content: inp.content.trim(),
        tags: (inp.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
        createdAt: now,
        updatedAt: now,
        summary: null,
        keyConcepts: [],
        enrichmentError: null,
        links: [],
        backlinks: [],
      };
      notes.set(id, created);
      return Response.json({ data: { createNote: hydrateNote(created) } });
    }

    if (query.includes('mutation UpdateNote')) {
      const id = String(variables.id);
      const existing = notes.get(id);
      if (!existing) {
        return Response.json({ errors: [{ message: 'note does not exist' }] });
      }
      const inp = variables.input as {
        title?: string;
        content?: string;
        tags?: string[];
      };
      const updated: Note = {
        ...existing,
        title: inp.title !== undefined ? inp.title.trim() : existing.title,
        content: inp.content !== undefined ? inp.content.trim() : existing.content,
        tags:
          inp.tags !== undefined
            ? inp.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
            : existing.tags,
        updatedAt: '2026-11-08T12:05:00Z',
      };
      notes.set(id, updated);
      return Response.json({ data: { updateNote: hydrateNote(updated) } });
    }

    if (query.includes('mutation DeleteNote')) {
      const id = String(variables.id);
      const existed = notes.delete(id);
      for (const [linkId, link] of links.entries()) {
        if (link.sourceNoteId === id || link.targetNoteId === id) {
          links.delete(linkId);
        }
      }
      return Response.json({ data: { deleteNote: existed } });
    }

    if (query.includes('mutation RetryNoteEnrichment')) {
      const id = String(variables.id);
      const existing = notes.get(id);
      if (!existing) {
        return Response.json({ errors: [{ message: 'note does not exist' }] });
      }
      const cleared: Note = { ...existing, enrichmentError: null };
      notes.set(id, cleared);
      return Response.json({ data: { retryNoteEnrichment: hydrateNote(cleared) } });
    }

    if (query.includes('mutation LinkNotes')) {
      const sourceId = String(variables.sourceId);
      const targetId = String(variables.targetId);
      const description =
        typeof variables.description === 'string' ? variables.description : null;
      const link: Link = {
        id: `link-${seq++}`,
        sourceNoteId: sourceId,
        targetNoteId: targetId,
        description,
        createdAt: now,
      };
      links.set(link.id, link);
      return Response.json({ data: { linkNotes: link } });
    }

    if (query.includes('mutation UnlinkNotes')) {
      const linkId = String(variables.linkId);
      return Response.json({ data: { unlinkNotes: links.delete(linkId) } });
    }

    if (query.includes('query GetNotes ')) {
      return Response.json({
        data: { notes: Array.from(notes.values()).map(hydrateNote) },
      });
    }

    if (query.includes('query GetNote(')) {
      const found = notes.get(String(variables.id));
      return Response.json({
        data: { note: found ? hydrateNote(found) : null },
      });
    }

    if (query.includes('query GetNotesByTag')) {
      const tag = String(variables.tag);
      const matched = Array.from(notes.values())
        .filter((n) => n.tags.includes(tag))
        .map(hydrateNote);
      return Response.json({ data: { notesByTag: matched } });
    }

    if (query.includes('query GetLinks')) {
      const noteId = String(variables.noteId);
      return Response.json({
        data: {
          links: Array.from(links.values()).filter((l) => l.sourceNoteId === noteId),
        },
      });
    }

    if (query.includes('query GetBacklinks')) {
      const noteId = String(variables.noteId);
      const result = Array.from(links.values())
        .filter((l) => l.targetNoteId === noteId)
        .map((l) => {
          const src = notes.get(l.sourceNoteId);
          return {
            id: l.id,
            description: l.description,
            createdAt: l.createdAt,
            sourceNote: {
              id: l.sourceNoteId,
              title: src?.title ?? 'Untitled Note',
              updatedAt: src?.updatedAt ?? now,
            },
          };
        });
      return Response.json({ data: { backlinks: result } });
    }

    if (query.includes('query SearchNotes')) {
      const q = String(variables.query).toLowerCase();
      const matched = Array.from(notes.values())
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q),
        )
        .map(hydrateNote);
      return Response.json({ data: { searchNotes: matched } });
    }

    if (query.includes('query SemanticSearch')) {
      const all = Array.from(notes.values()).map((n) => ({
        note: hydrateNote(n),
        score: 0.84,
        reason: 'Conceptually similar',
        matchType: 'semantic',
      }));
      return Response.json({ data: { semanticSearch: all } });
    }

    if (query.includes('query HybridSearch')) {
      const all = Array.from(notes.values()).map((n) => ({
        note: hydrateNote(n),
        score: 0.88,
        reason: 'Keyword match',
        matchType: 'keyword',
      }));
      return Response.json({ data: { hybridSearch: all } });
    }

    if (query.includes('query SmartSearch')) {
      const all = Array.from(notes.values()).map((n) => ({
        note: hydrateNote(n),
        score: 0.91,
        reason: 'Synthesized relevance',
        matchType: 'ai',
      }));
      return Response.json({
        data: {
          smartSearch: {
            results: all,
            explanation: 'Connected notes explain local-first PKM architecture.',
            gaps: ['Add backup recovery benchmarks'],
            connections: ['Link SQLite storage note with GraphQL schema note'],
          },
        },
      });
    }

    if (query.includes('query CheckRelationship')) {
      return Response.json({
        data: {
          checkRelationship: 'Note A provides the storage layer used by Note B.',
        },
      });
    }

    if (query.includes('query GetAiSettings')) {
      return Response.json({ data: { aiSettings } });
    }

    if (query.includes('mutation SaveAiSettings')) {
      const inp = variables.input as {
        enabled: boolean;
        provider: string;
        baseUrl: string;
        model: string;
        apiKey?: string;
        embedBaseUrl: string;
        embedModel: string;
      };
      aiSettings = {
        enabled: inp.enabled,
        provider: inp.provider,
        baseUrl: inp.baseUrl,
        model: inp.model,
        hasApiKey:
          inp.apiKey !== undefined ? inp.apiKey.length > 0 : aiSettings.hasApiKey,
        embedBaseUrl: inp.embedBaseUrl,
        embedModel: inp.embedModel,
      };
      return Response.json({ data: { saveAISettings: aiSettings } });
    }

    if (query.includes('mutation ListAiModels')) {
      return Response.json({
        data: {
          listAIModels: {
            models: ['llama3.2', 'nomic-embed-text'],
            error: null,
          },
        },
      });
    }

    return Response.json({ errors: [{ message: `Unhandled query: ${query}` }] });
  };

  return handler;
}

describe('End-to-end GraphQL operations lifecycle (isolated in-memory store)', () => {
  beforeEach(() => {
    globalThis.fetch = createInMemoryGraphQLServer();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('completes full note CRUD, tags, bidirectional linking, search modes, and AI settings', async () => {
    const first = await createNote({
      title: 'SQLite Storage Engine',
      content: 'Pure Go SQLite with WAL and foreign key cascade.',
      tags: ['SQLite', 'Architecture'],
    });
    const second = await createNote({
      title: 'GraphQL Schema Layer',
      content: 'Exposes notes, links, backlinks, and search queries.',
      tags: ['GraphQL', 'Architecture'],
    });

    const allNotes = await fetchNotes();
    assert.equal(allNotes.length, 2);

    const updatedFirst = await updateNote(first.id, {
      title: 'SQLite Local-First Engine',
      content: 'Pure Go SQLite with WAL, busy timeout, and cascade delete.',
      tags: ['sqlite', 'architecture', 'local-first'],
    });
    assert.equal(updatedFirst.title, 'SQLite Local-First Engine');
    assert.deepEqual(updatedFirst.tags, ['sqlite', 'architecture', 'local-first']);

    const retried = await retryNoteEnrichment(first.id);
    assert.equal(retried.id, first.id);
    assert.equal(retried.enrichmentError, null);

    const byTag = await fetchNotesByTag('architecture');
    assert.equal(byTag.length, 2);

    const link = await linkNotes(second.id, first.id, 'persists entities in');
    assert.equal(link.sourceNoteId, second.id);
    assert.equal(link.targetNoteId, first.id);

    const outgoing = await fetchNoteLinks(second.id);
    assert.equal(outgoing.length, 1);

    const incoming = await fetchNoteBacklinks(first.id);
    assert.equal(incoming.length, 1);
    assert.equal(incoming[0].sourceNote.id, second.id);
    assert.equal(incoming[0].description, 'persists entities in');

    const keyword = await searchNotesKeyword('WAL');
    assert.equal(keyword.length, 1);
    assert.equal(keyword[0].id, first.id);

    const semantic = await fetchSemanticSearch('database persistence');
    assert.equal(semantic.length, 2);

    const hybrid = await fetchHybridSearch('GraphQL');
    assert.equal(hybrid.length, 2);

    const smart = await fetchSmartSearch('how does storage connect to API?');
    assert.equal(smart.results.length, 2);
    assert.equal(smart.gaps.length, 1);
    assert.equal(smart.connections.length, 1);

    const rel = await fetchCheckRelationship(first.id, second.id);
    assert.ok(rel.includes('storage layer'));

    const settings = await fetchAiSettings();
    assert.equal(settings.enabled, true);

    const savedSettings = await saveAiSettings({
      enabled: false,
      provider: 'ollama',
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3.2',
      embedBaseUrl: 'http://localhost:11434/v1',
      embedModel: 'nomic-embed-text',
    });
    assert.equal(savedSettings.enabled, false);

    const models = await fetchAiModels({
      provider: 'ollama',
      baseUrl: 'http://localhost:11434/v1',
    });
    assert.deepEqual(models.models, ['llama3.2', 'nomic-embed-text']);

    const unlinked = await unlinkNotes(link.id);
    assert.equal(unlinked, true);
    assert.equal((await fetchNoteBacklinks(first.id)).length, 0);

    const deleted = await deleteNote(first.id);
    assert.equal(deleted, true);
    assert.equal(await fetchNoteById(first.id), null);
  });
});
