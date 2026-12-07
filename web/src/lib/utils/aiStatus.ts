import type {
  AiSettings,
  Note,
  SearchResult,
  SmartSearchResponse,
} from '../graphql/types';

export type AiStatus = 'loading' | 'on' | 'off' | 'unavailable';

export function resolveAiStatus(
  settings: AiSettings | null,
  isLoadingSettings: boolean,
  isAiRuntimeUnavailable: boolean,
): AiStatus {
  if (settings) {
    if (!settings.enabled) {
      return 'off';
    }
    return isAiRuntimeUnavailable ? 'unavailable' : 'on';
  }
  return isLoadingSettings ? 'loading' : 'unavailable';
}

export function isAiFallbackResultList(results: SearchResult[]): boolean {
  return (
    results.length > 0 &&
    results.every((item) => item.reason.toLowerCase().includes('ai unavailable'))
  );
}

export function isAiFallbackSmartResponse(resp: SmartSearchResponse): boolean {
  const lower = resp.explanation.toLowerCase();
  return (
    lower.includes('ai features are disabled') ||
    lower.includes('ai unavailable')
  );
}

export function isAiConnectionErrorMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('ai ') ||
    lower.includes('ai client') ||
    lower.includes('ollama') ||
    lower.includes('embedding') ||
    lower.includes('connection refused') ||
    lower.includes('econnrefused')
  );
}

export function hasNoteEnrichmentMetadata(note: Note | null | undefined): boolean {
  return Boolean(note && (note.summary || note.keyConcepts.length > 0));
}

export function hasFreshEnrichment(
  note: Note | null | undefined,
  baselineUpdatedAt: string | null,
  baselineHadMetadata: boolean,
): boolean {
  if (!note || note.enrichmentError || !hasNoteEnrichmentMetadata(note)) {
    return false;
  }
  if (!baselineHadMetadata || !baselineUpdatedAt) {
    return true;
  }
  return note.updatedAt !== baselineUpdatedAt;
}
