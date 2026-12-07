import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { executeGraphQL, GraphQLRequestError } from '../client';
import { createNote, linkNotes, searchNotesKeyword, updateNote } from '../operations';

const originalFetch = globalThis.fetch;

interface CapturedRequest {
  url: string;
  method?: string;
  body: { query: string; variables: Record<string, unknown> };
}

function mockFetchJson(
  payload: unknown,
  options?: { status?: number; statusText?: string },
): CapturedRequest[] {
  const calls: CapturedRequest[] = [];
  const status = options?.status ?? 200;
  const statusText = options?.statusText ?? 'OK';

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawBody = typeof init?.body === 'string' ? init.body : '{}';
    calls.push({
      url: String(input),
      method: init?.method,
      body: JSON.parse(rawBody) as {
        query: string;
        variables: Record<string, unknown>;
      },
    });
    return new Response(JSON.stringify(payload), {
      status,
      statusText,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  return calls;
}

describe('GraphQL client and operations', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('always posts to relative /query with GraphQL variables', async () => {
    const calls = mockFetchJson({
      data: {
        searchNotes: [
          {
            id: 'n1',
            title: 'Local First Notes',
            content: 'Stored in SQLite',
            tags: ['sqlite'],
            createdAt: '2026-11-01T00:00:00Z',
            updatedAt: '2026-11-01T00:00:00Z',
            summary: null,
            keyConcepts: [],
            links: [],
            backlinks: [],
          },
        ],
      },
    });

    const userInput = 'sqlite "injection" $var';
    const results = await searchNotesKeyword(userInput);

    assert.equal(results.length, 1);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, '/query');
    assert.equal(calls[0].method, 'POST');
    assert.equal(calls[0].body.variables.query, userInput);
    assert.equal(calls[0].body.query.includes(userInput), false);
  });

  it('surfaces GraphQL errors, HTTP errors, and network failures accurately', async () => {
    mockFetchJson({
      errors: [{ message: 'note does not exist' }],
    });
    await assert.rejects(
      () => executeGraphQL('{ notes { id } }'),
      (err: Error) =>
        err instanceof GraphQLRequestError &&
        err.message.includes('note does not exist'),
    );

    mockFetchJson({}, { status: 502, statusText: 'Bad Gateway' });
    await assert.rejects(
      () => executeGraphQL('{ notes { id } }'),
      (err: Error) =>
        err instanceof GraphQLRequestError && err.status === 502,
    );

    globalThis.fetch = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    await assert.rejects(
      () => executeGraphQL('{ notes { id } }'),
      (err: Error) =>
        err instanceof GraphQLRequestError && err.isNetworkError === true,
    );
  });

  it('validates and trims user input on createNote, updateNote, and linkNotes', async () => {
    await assert.rejects(
      () => createNote({ title: '   ', content: 'Body', tags: [] }),
      /cannot be empty/i,
    );

    await assert.rejects(
      () => updateNote('n1', { title: '   ' }),
      /cannot be empty/i,
    );

    const calls = mockFetchJson({
      data: {
        linkNotes: {
          id: 'l1',
          sourceNoteId: 'n1',
          targetNoteId: 'n2',
          description: null,
          createdAt: '2026-11-01T00:00:00Z',
        },
      },
    });

    const createdLink = await linkNotes('n1', 'n2', '   ');
    assert.equal(createdLink.id, 'l1');
    assert.equal(calls[0].body.variables.description, null);
  });
});
