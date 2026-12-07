import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildListAiModelsInput,
  buildSaveAiSettingsInput,
  parseAiModelList,
  parseAiSettings,
  parseBacklinkList,
  parseLink,
  parseNote,
  parseNoteList,
  parseSearchResultList,
  parseSmartSearchResponse,
} from '../validators';

describe('GraphQL runtime validators and input builders', () => {
  it('parses valid notes and filters malformed list items', () => {
    const raw = [
      {
        id: 'n1',
        title: 'Distributed Consensus',
        content: 'Notes on Raft and Paxos.',
        tags: ['systems', 42, 'raft'],
        createdAt: '2026-10-01T10:00:00Z',
        updatedAt: '2026-10-02T12:00:00Z',
        summary: '   ',
        keyConcepts: ['leader election', null],
        enrichmentError: 'AI rate limit exceeded.',
        links: [
          {
            id: 'l1',
            sourceNoteId: 'n1',
            targetNoteId: 'n2',
            description: 'expands on',
            createdAt: '2026-10-02T12:00:00Z',
          },
          { id: '', sourceNoteId: 'n1', targetNoteId: 'n3' },
        ],
        backlinks: [],
      },
      { id: '' },
      null,
      'invalid',
    ];

    const notes = parseNoteList(raw);
    assert.equal(notes.length, 1);
    assert.equal(notes[0].id, 'n1');
    assert.deepEqual(notes[0].tags, ['systems', 'raft']);
    assert.equal(notes[0].summary, null);
    assert.deepEqual(notes[0].keyConcepts, ['leader election']);
    assert.equal(notes[0].enrichmentError, 'AI rate limit exceeded.');
    assert.equal(notes[0].links.length, 1);
    assert.equal(notes[0].links[0].description, 'expands on');
  });

  it('defaults missing note title to Untitled Note and rejects missing id', () => {
    assert.equal(parseNote(null), null);
    assert.equal(parseNote({ title: 'No ID' }), null);

    const minimal = parseNote({ id: 'abc' });
    assert.ok(minimal);
    assert.equal(minimal.title, 'Untitled Note');
    assert.equal(minimal.content, '');
    assert.deepEqual(minimal.tags, []);
    assert.equal(minimal.enrichmentError, null);
  });

  it('parses links and backlinks safely', () => {
    assert.equal(parseLink({ id: 'l1', sourceNoteId: 'a' }), null);

    const backlinks = parseBacklinkList([
      {
        id: 'b1',
        description: 'references',
        createdAt: '2026-10-01T00:00:00Z',
        sourceNote: { id: 's1', title: 'Source', updatedAt: '2026-10-01T00:00:00Z' },
      },
      { id: 'b2', sourceNote: null },
    ]);
    assert.equal(backlinks.length, 1);
    assert.equal(backlinks[0].sourceNote.id, 's1');
  });

  it('parses search results and smart search responses with untrusted fields', () => {
    const results = parseSearchResultList([
      {
        note: { id: 'n1', title: 'A' },
        score: 0.87,
        reason: 'Conceptually similar',
        matchType: 'semantic',
      },
      {
        note: { id: 'n2', title: 'B' },
        score: Number.NaN,
        reason: 123,
        matchType: null,
      },
      { note: null, score: 0.9 },
    ]);
    assert.equal(results.length, 2);
    assert.equal(results[0].score, 0.87);
    assert.equal(results[1].score, 0);
    assert.equal(results[1].reason, '');

    const smart = parseSmartSearchResponse({
      results: [{ note: { id: 'n1' }, score: 0.92, reason: 'Direct match', matchType: 'ai' }],
      explanation: 'Synthesis overview',
      gaps: ['Missing benchmark data', 99],
      connections: ['Link n1 with n3'],
    });
    assert.equal(smart.results.length, 1);
    assert.equal(smart.explanation, 'Synthesis overview');
    assert.deepEqual(smart.gaps, ['Missing benchmark data']);
    assert.deepEqual(parseSmartSearchResponse(null), {
      results: [],
      explanation: '',
      gaps: [],
      connections: [],
    });
  });

  it('validates AI settings, model lists, and settings inputs', () => {
    assert.equal(parseAiSettings({ enabled: 'yes' }), null);

    const parsedSettings = parseAiSettings({
      enabled: true,
      provider: 'ollama',
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3.2',
      hasApiKey: false,
      embedBaseUrl: 'http://localhost:11434/v1',
      embedModel: 'nomic-embed-text',
    });
    assert.ok(parsedSettings);
    assert.equal(parsedSettings.provider, 'ollama');

    const modelList = parseAiModelList({
      models: ['models/gemini-2.5-flash', ' gemini-2.5-flash ', '  ', 'llama3.2'],
      error: '',
    });
    assert.deepEqual(modelList.models, ['gemini-2.5-flash', 'llama3.2']);
    assert.equal(modelList.error, null);

    const cleanSave = buildSaveAiSettingsInput({
      enabled: true,
      provider: ' ollama ',
      baseUrl: 'http://localhost:11434/v1///',
      model: ' llama3.2 ',
      embedBaseUrl: 'http://localhost:11434/v1/',
      embedModel: ' nomic-embed-text ',
    });
    assert.equal(cleanSave.baseUrl, 'http://localhost:11434/v1');
    assert.equal(cleanSave.embedBaseUrl, 'http://localhost:11434/v1');
    assert.equal(cleanSave.model, 'llama3.2');

    assert.throws(
      () =>
        buildSaveAiSettingsInput({
          enabled: true,
          provider: 'ollama',
          baseUrl: '   ',
          model: 'llama3.2',
          embedBaseUrl: '',
          embedModel: '',
        }),
      /base URL/i,
    );

    const listInput = buildListAiModelsInput({
      provider: ' openai ',
      baseUrl: 'https://api.openai.com/v1/',
      apiKey: ' sk-test ',
    });
    assert.deepEqual(listInput, {
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test',
    });
  });
});
