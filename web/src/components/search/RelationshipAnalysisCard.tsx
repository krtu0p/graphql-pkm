import { ErrorState } from '../common/ErrorState';

export interface RelationshipAnalysisCardProps {
  title?: string;
  analysis: string | null;
  isChecking: boolean;
  errorMessage: string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  onOpenSettings?: () => void;
}

export function RelationshipAnalysisCard({
  title = 'AI Relationship Analysis',
  analysis,
  isChecking,
  errorMessage,
  onRetry,
  onDismiss,
  onOpenSettings,
}: RelationshipAnalysisCardProps) {
  if (!isChecking && !errorMessage && !analysis) {
    return null;
  }

  return (
    <div
      className="relationship-feedback-wrap"
      aria-live="polite"
      aria-atomic="true"
    >
      {isChecking && (
        <div className="relationship-result-card" role="status">
          <div className="relationship-result-header">
            <span className="context-section-heading">{title}</span>
          </div>
          <p className="insight-placeholder-text">
            Analyzing relationship with AI…
          </p>
        </div>
      )}

      {!isChecking && errorMessage && (
        <div className="relationship-error-stack">
          <ErrorState
            title="Relationship check failed"
            message={errorMessage}
            onRetry={onRetry}
          />
          {(onOpenSettings || onDismiss) && (
            <div className="relationship-error-links">
              {onOpenSettings && (
                <button
                  type="button"
                  className="inline-link"
                  onClick={onOpenSettings}
                >
                  Open AI Settings
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  className="inline-link"
                  onClick={onDismiss}
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {!isChecking && analysis && (
        <div
          className="relationship-result-card"
          role="region"
          aria-label={title}
        >
          <div className="relationship-result-header">
            <span className="context-section-heading">{title}</span>
            {onDismiss && (
              <button
                type="button"
                className="icon-btn"
                onClick={onDismiss}
                aria-label="Dismiss relationship analysis"
              >
                Dismiss
              </button>
            )}
          </div>
          <p className="smart-explanation-body">{analysis}</p>
        </div>
      )}
    </div>
  );
}
