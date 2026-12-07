import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  clearDraftBackup,
  loadDraftBackup,
  saveDraftBackup,
} from '../draftStorage';
import { areTagsEqual, isDraftUnchanged } from '../noteDraft';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('Note draft comparison and temporary localStorage backup', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).window = {
      localStorage: new MemoryStorage(),
    };
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  });

  it('compares tag arrays and draft snapshots matching backend normalization', () => {
    assert.equal(areTagsEqual(['a', 'b'], ['a', 'b']), true);
    assert.equal(areTagsEqual(['a', 'b'], ['b', 'a']), false);

    const saved = {
      title: 'Editorial Design',
      content: 'Brown and white palette.',
      tags: ['design', 'ui'],
    };

    assert.equal(
      isDraftUnchanged(
        {
          title: '  Editorial Design  ',
          content: 'Brown and white palette.\n',
          tags: [' DESIGN ', 'UI'],
        },
        saved,
      ),
      true,
    );

    // Case-only edits in title or content must still be treated as changed
    assert.equal(
      isDraftUnchanged(
        {
          title: 'editorial design',
          content: 'Brown and white palette.',
          tags: ['design', 'ui'],
        },
        saved,
      ),
      false,
    );
  });

  it('saves, loads, validates, and clears unsaved draft backups', () => {
    assert.equal(loadDraftBackup('note-1'), null);

    saveDraftBackup({
      noteId: 'note-1',
      title: 'Unsaved Draft',
      content: 'Preserved during temporary failure',
      tags: ['draft'],
      savedAt: 1700000000000,
    });

    const loaded = loadDraftBackup('note-1');
    assert.ok(loaded);
    assert.equal(loaded.title, 'Unsaved Draft');
    assert.deepEqual(loaded.tags, ['draft']);

    clearDraftBackup('note-1');
    assert.equal(loadDraftBackup('note-1'), null);

    // Corrupt JSON should return null without throwing
    window.localStorage.setItem('folio_unsaved_draft_new', '{broken json');
    assert.equal(loadDraftBackup(null), null);
  });
});
