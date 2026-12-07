import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AiSettings, Note } from '../../graphql/types';
import {
  hasFreshEnrichment,
  isAiConnectionErrorMessage,
  isAiFallbackResultList,
  isAiFallbackSmartResponse,
  resolveAiStatus,
} from '../aiStatus';

const baseSettings: AiSettings = {
  enabled: true,
  provider: 'ollama',
  baseUrl: 'http://localhost:11434/v1',
  model: 'llama3.2',
  hasApiKey: false,
  embedBaseUrl: 'http://localhost:11434/v1',
  embedModel: 'nomic-embed-text',
};

const sampleNote: Note = {
  id: 'n1',
  title: 'Sample',
  content: 'Body',
  tags: [],
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  summary: null,
  keyConcepts: [],
  enrichmentError: null,
  links: [],
  backlinks: [],
};

describe('AI status resolution, fallback detection, and enrichment checks', () => {
  it('prioritizes explicit settings off over runtime unavailability', () => {
    assert.equal(resolveAiStatus(null, true, false), 'loading');
    assert.equal(resolveAiStatus(null, false, false), 'unavailable');
    assert.equal(
      resolveAiStatus({ ...baseSettings, enabled: false }, false, true),
      'off',
    );
    assert.equal(resolveAiStatus(baseSettings, false, false), 'on');
    assert.equal(resolveAiStatus(baseSettings, false, true), 'unavailable');
  });

  it('detects backend AI search fallback responses and connection errors', () => {
    assert.equal(
      isAiFallbackResultList([
        {
          note: sampleNote,
          score: 1,
          reason: 'Keyword match (AI unavailable)',
          matchType: 'keyword',
        },
      ]),
      true,
    );

    assert.equal(
      isAiFallbackSmartResponse({
        results: [],
        explanation: 'AI features are disabled; showing keyword search results.',
        gaps: [],
        connections: [],
      }),
      true,
    );

    assert.equal(
      isAiConnectionErrorMessage('dial tcp 127.0.0.1:11434: connect: connection refused'),
      true,
    );
    assert.equal(isAiConnectionErrorMessage('Title cannot be empty'), false);
  });

  it('distinguishes initial enrichment from updated enrichment on previously enriched notes', () => {
    assert.equal(hasFreshEnrichment(sampleNote, '2026-07-01T00:00:00Z', false), false);

    const newlyEnriched: Note = {
      ...sampleNote,
      summary: 'Generated summary',
    };
    assert.equal(
      hasFreshEnrichment(newlyEnriched, '2026-07-01T00:00:00Z', false),
      true,
    );

    // When a note already had metadata at save time, updatedAt must advance
    assert.equal(
      hasFreshEnrichment(newlyEnriched, '2026-07-01T00:00:00Z', true),
      false,
    );
    assert.equal(
      hasFreshEnrichment(
        { ...newlyEnriched, updatedAt: '2026-07-01T00:00:18Z' },
        '2026-07-01T00:00:00Z',
        true,
      ),
      true,
    );

    assert.equal(
      hasFreshEnrichment(
        {
          ...newlyEnriched,
          updatedAt: '2026-07-01T00:00:18Z',
          enrichmentError: 'AI rate limit exceeded. Wait a moment and try again.',
        },
        '2026-07-01T00:00:00Z',
        true,
      ),
      false,
    );
  });
});
