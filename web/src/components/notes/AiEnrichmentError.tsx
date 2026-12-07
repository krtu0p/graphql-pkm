export interface AiEnrichmentErrorProps {
  message: string;
  onRetry?: () => void;
  onOpenSettings?: () => void;
}

export function AiEnrichmentError({
  message,
  onRetry,
  onOpenSettings,
}: AiEnrichmentErrorProps) {
  return (
    <div className="enrichment-error-box" role="alert">
      <div className="enrichment-error-header">
        <svg
          className="enrichment-error-icon"
          width="15"
          height="15"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7.5" />
          <path strokeLinecap="round" d="M10 6.5v4.25" />
          <circle cx="10" cy="13.5" r="0.85" fill="currentColor" stroke="none" />
        </svg>
        <strong className="enrichment-error-title">AI generation error</strong>
      </div>
      <p className="enrichment-error-message">{message}</p>
      {(onRetry || onOpenSettings) && (
        <div className="enrichment-error-actions">
          {onRetry && (
            <button type="button" className="icon-btn" onClick={onRetry}>
              Retry
            </button>
          )}
          {onOpenSettings && (
            <button type="button" className="inline-link" onClick={onOpenSettings}>
              AI Settings
            </button>
          )}
        </div>
      )}
    </div>
  );
}
