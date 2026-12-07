import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Note } from '../../graphql/types';
import {
  createExcerpt,
  formatDateTime,
  formatRelativeDate,
  normalizeTag,
} from '../format';
import {
  filterAndSortNotes,
  getRecentNotes,
  summarizeNoteTags,
} from '../noteFilters';

function makeNote(partial: Partial<Note> & { id: string }): Note {
  return {
    id: partial.id,
    title: partial.title ?? 'Untitled',
    content: partial.content ?? '',
    tags: partial.tags ?? [],
    createdAt: partial.createdAt ?? '2026-01-01T00:00:00Z',
    updatedAt: partial.updatedAt ?? '2026-01-01T00:00:00Z',
    summary: partial.summary ?? null,
    keyConcepts: partial.keyConcepts ?? [],
    enrichmentError: partial.enrichmentError ?? null,
    links: partial.links ?? [],
    backlinks: partial.backlinks ?? [],
  };
}

describe('Formatting, tag normalization, and library filters', () => {
  it('formats dates, excerpts, and normalized tags', () => {
    assert.equal(formatDateTime(''), 'Unknown date');
    assert.equal(formatDateTime('not-a-date'), 'Unknown date');
    assert.equal(formatRelativeDate('invalid'), 'Unknown date');

    const nowIso = new Date(Date.now() - 10_000).toISOString();
    assert.equal(formatRelativeDate(nowIso), 'Just now');

    assert.equal(createExcerpt('   '), 'No content written yet.');
    assert.equal(createExcerpt('Short text', 50), 'Short text');
    assert.equal(
      createExcerpt('Alpha   beta   gamma   delta', 11),
      'Alpha beta…',
    );

    assert.equal(normalizeTag('  ##Architecture '), 'architecture');
  });

  it('summarizes tags, selects recent notes, and filters/sorts library notes', () => {
    const notes: Note[] = [
      makeNote({
        id: '1',
        title: 'Zettelkasten Principles',
        content: 'Atomic notes connected with links.',
        tags: ['pkm', 'writing'],
        createdAt: '2026-05-01T00:00:00Z',
        updatedAt: '2026-05-03T00:00:00Z',
      }),
      makeNote({
        id: '2',
        title: 'Architecture Decision Record',
        content: 'SQLite local storage.',
        tags: ['pkm', 'sqlite'],
        summary: 'Local-first storage architecture',
        createdAt: '2026-05-04T00:00:00Z',
        updatedAt: '2026-05-05T00:00:00Z',
      }),
      makeNote({
        id: '3',
        title: 'Book Notes',
        content: 'Editorial typography.',
        tags: ['reading'],
        createdAt: '2026-05-02T00:00:00Z',
        updatedAt: '2026-05-02T00:00:00Z',
      }),
    ];

    const tagSummaries = summarizeNoteTags(notes);
    assert.equal(tagSummaries[0].tag, 'pkm');
    assert.equal(tagSummaries[0].count, 2);
    assert.equal(tagSummaries[0].latestUpdatedAt, '2026-05-05T00:00:00Z');

    const recent = getRecentNotes(notes, 2);
    assert.deepEqual(
      recent.map((n) => n.id),
      ['2', '1'],
    );

    const bySummary = filterAndSortNotes(
      notes,
      null,
      'local-first',
      'updated-desc',
    );
    assert.deepEqual(
      bySummary.map((n) => n.id),
      ['2'],
    );

    const byTagSortedTitle = filterAndSortNotes(
      notes,
      'pkm',
      '',
      'title-asc',
    );
    assert.deepEqual(
      byTagSortedTitle.map((n) => n.id),
      ['2', '1'],
    );
  });
});
