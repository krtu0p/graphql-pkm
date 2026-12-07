import type { EnrichmentState } from '../../hooks/useNotesWorkspace';
import type { AiStatus } from '../../lib/utils/aiStatus';

export interface AiEnrichmentStatusProps {
  kind: 'summary' | 'concepts';
  enrichment: EnrichmentState;
  aiStatus: AiStatus;
  onRefreshMetadata?: () => void;
  onOpenSettings?: () => void;
}

function StatusGlyph({ variant }: { variant: 'clock' | 'settings' | 'note' }) {
  if (variant === 'clock') {
    return (
      <svg
        className="enrichment-status-icon"
        width="13"
        height="13"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="7" />
        <path strokeLinecap="round" d="M10 6.25V10l2.5 1.75" />
      </svg>
    );
  }

  if (variant === 'settings') {
    return (
      <svg
        className="enrichment-status-icon"
        width="13"
        height="13"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="2.5" />
        <path
          strokeLinecap="round"
          d="M10 3.75v1.5M10 14.75v1.5M3.75 10h1.5M14.75 10h1.5"
        />
      </svg>
    );
  }

  return (
    <svg
      className="enrichment-status-icon"
      width="13"
      height="13"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5.5 3.75h6.75l2.75 2.75v9.75h-9.5V3.75Z"
      />
      <path strokeLinecap="round" d="M8 9.5h4M8 12.5h2.75" />
    </svg>
  );
}

export function AiEnrichmentStatus({
  kind,
  enrichment,
  aiStatus,
  onRefreshMetadata,
  onOpenSettings,
}: AiEnrichmentStatusProps) {
  const activeLabel =
    kind === 'summary' ? 'Generating summary…' : 'Extracting key concepts…';
  const idleLabel =
    kind === 'summary'
      ? 'Summary not generated yet.'
      : 'Key concepts not extracted yet.';

  if (enrichment.isPolling) {
    return (
      <p className="insight-placeholder-text enrichment-status-line" aria-live="polite" aria-atomic="true">
        <StatusGlyph variant="clock" />
        <span>{activeLabel}</span>
      </p>
    );
  }

  if (aiStatus === 'off') {
    return (
      <p className="insight-placeholder-text enrichment-status-line" aria-live="polite" aria-atomic="true">
        <StatusGlyph variant="settings" />
        <span>
          AI is off.{' '}
          {onOpenSettings ? (
            <button type="button" className="inline-link" onClick={onOpenSettings}>
              Turn it on in Settings
            </button>
          ) : (
            'Turn it on in Settings'
          )}
          .
        </span>
      </p>
    );
  }

  if (aiStatus === 'unavailable') {
    return (
      <p className="insight-placeholder-text enrichment-status-line" aria-live="polite" aria-atomic="true">
        <StatusGlyph variant="settings" />
        <span>
          AI provider is unavailable.{' '}
          {onOpenSettings ? (
            <button type="button" className="inline-link" onClick={onOpenSettings}>
              Check AI Settings
            </button>
          ) : (
            'Check AI Settings'
          )}
          .
        </span>
      </p>
    );
  }

  if (enrichment.hasTimedOut) {
    return (
      <p className="insight-placeholder-text enrichment-status-line" aria-live="polite" aria-atomic="true">
        <StatusGlyph variant="clock" />
        <span>
          Still not ready.{' '}
          {onRefreshMetadata ? (
            <button type="button" className="inline-link" onClick={onRefreshMetadata}>
              Check again
            </button>
          ) : (
            'Try refreshing shortly.'
          )}
        </span>
      </p>
    );
  }

  return (
    <p className="insight-placeholder-text enrichment-status-line" aria-live="polite" aria-atomic="true">
      <StatusGlyph variant="note" />
      <span>{idleLabel}</span>
    </p>
  );
}
