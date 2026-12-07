import { useEffect, useState } from 'react';
import { Button } from '../common/Button';
import { ErrorState } from '../common/ErrorState';
import { Input } from '../common/Input';
import { WarningNotice } from './AiSettingsIcons';

export interface AiEmbeddingSectionProps {
  provider: string;
  isOllama: boolean;
  embedBaseUrl: string;
  embedModel: string;
  embeddingModels: string[];
  embeddingModelsError: string | null;
  hasLoadedEmbeddingModels: boolean;
  isLoadingEmbeddingModels: boolean;
  isSaving: boolean;
  isLoading: boolean;
  onEmbedBaseUrlChange: (value: string) => void;
  onEmbedModelChange: (value: string) => void;
  onLoadEmbeddingModels: () => void;
}

export function AiEmbeddingSection({
  provider,
  isOllama,
  embedBaseUrl,
  embedModel,
  embeddingModels,
  embeddingModelsError,
  hasLoadedEmbeddingModels,
  isLoadingEmbeddingModels,
  isSaving,
  isLoading,
  onEmbedBaseUrlChange,
  onEmbedModelChange,
  onLoadEmbeddingModels,
}: AiEmbeddingSectionProps) {
  const [isCustomEmbeddingModel, setIsCustomEmbeddingModel] = useState(false);
  const [showAllEmbeddingModels, setShowAllEmbeddingModels] = useState(false);

  useEffect(() => {
    setIsCustomEmbeddingModel(false);
    setShowAllEmbeddingModels(false);
  }, [provider]);

  const embeddingModelsForProvider = showAllEmbeddingModels
    ? embeddingModels
    : embeddingModels.filter((item) => item.toLowerCase().includes('embed'));
  const hasEmbeddingModelOptions =
    embeddingModelsForProvider.length > 0 && !embeddingModelsError;
  const showEmbeddingModelSelect =
    hasEmbeddingModelOptions && !isCustomEmbeddingModel;
  const embeddingModelFieldId = showEmbeddingModelSelect
    ? 'ai-embed-model-select'
    : 'ai-embed-model-input';
  const showNoEmbeddingModels =
    hasLoadedEmbeddingModels &&
    !embeddingModelsError &&
    embeddingModelsForProvider.length === 0;
  const showNotEmbeddingModelWarning =
    embedModel.trim().length > 0 &&
    !embedModel.toLowerCase().includes('embed');
  const showMissingEmbeddingModelWarning =
    !isOllama && embedModel.trim().length === 0;
  const embedModelDescribedBy = [
    'ai-embed-model-help',
    showMissingEmbeddingModelWarning ? 'ai-embed-model-missing-warning' : '',
    showNotEmbeddingModelWarning ? 'ai-embed-model-warning' : '',
    showAllEmbeddingModels ? 'ai-embed-models-show-all-warning' : '',
    showNoEmbeddingModels ? 'ai-embed-models-empty' : '',
    embeddingModelsError ? 'ai-embed-models-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleSelectChange = (value: string) => {
    if (value === '__custom__') {
      setIsCustomEmbeddingModel(true);
      return;
    }
    setIsCustomEmbeddingModel(false);
    onEmbedModelChange(value);
  };

  return (
    <details className="settings-advanced">
      <summary>Advanced</summary>
      <div className="settings-advanced-content">
        <p id="ai-embed-settings-hint" className="settings-hint">
          Optional embedding settings for semantic and hybrid search. Leave the
          embedding base URL blank to reuse the chat endpoint.
        </p>
        <Input
          id="ai-embed-base-url"
          label="Embedding base URL"
          value={embedBaseUrl}
          onChange={(event) => onEmbedBaseUrlChange(event.target.value)}
          placeholder="http://localhost:11434/v1"
          autoComplete="off"
          spellCheck={false}
          disabled={isSaving || isLoading}
          aria-describedby="ai-embed-settings-hint"
        />

        <div className="settings-field">
          <div className="settings-label-row">
            <label htmlFor={embeddingModelFieldId} className="input-label">
              Embedding model
            </label>
            <Button
              variant="secondary"
              onClick={onLoadEmbeddingModels}
              disabled={isSaving || isLoadingEmbeddingModels}
            >
              {isLoadingEmbeddingModels ? 'Loading models…' : 'Load models'}
            </Button>
          </div>

          <p id="ai-embed-model-help" className="settings-hint">
            Choose a model with &apos;embed&apos; in its name. Chat models like
            gemini-2.5-flash or gpt-4o can&apos;t be used for embeddings. Leaving this
            blank falls back to nomic-embed-text, an Ollama model.
          </p>

          {embeddingModelsError && (
            <div id="ai-embed-models-error" aria-live="polite">
              <ErrorState
                title="Embedding models could not be loaded"
                message={embeddingModelsError}
                onRetry={onLoadEmbeddingModels}
              />
            </div>
          )}

          {showEmbeddingModelSelect ? (
            <select
              id="ai-embed-model-select"
              className="select-input"
              value={embedModel}
              onChange={(event) => handleSelectChange(event.target.value)}
              disabled={isSaving || isLoading}
              aria-describedby={embedModelDescribedBy || undefined}
            >
              <option value="">Select an embedding model…</option>
              {embedModel &&
                !embeddingModelsForProvider.includes(embedModel) && (
                  <option value={embedModel}>{embedModel} (current)</option>
                )}
              {embeddingModelsForProvider.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="__custom__">Custom model…</option>
            </select>
          ) : (
            <Input
              id="ai-embed-model-input"
              value={embedModel}
              onChange={(event) => onEmbedModelChange(event.target.value)}
              placeholder="nomic-embed-text"
              autoComplete="off"
              spellCheck={false}
              disabled={isSaving || isLoading}
              aria-describedby={embedModelDescribedBy || undefined}
            />
          )}

          <label className="settings-checkbox-row">
            <input
              type="checkbox"
              checked={showAllEmbeddingModels}
              onChange={(event) =>
                setShowAllEmbeddingModels(event.target.checked)
              }
              disabled={isSaving || isLoading}
              aria-describedby={
                showAllEmbeddingModels
                  ? 'ai-embed-models-show-all-warning'
                  : undefined
              }
            />
            <span>Show all models</span>
          </label>

          {showAllEmbeddingModels && (
            <WarningNotice id="ai-embed-models-show-all-warning">
              Only pick a model meant for embeddings, or semantic search will fail.
            </WarningNotice>
          )}

          {showNoEmbeddingModels && (
            <WarningNotice id="ai-embed-models-empty" live>
              No embedding models found for this provider. Semantic search will stay
              off. Chat and smart search still work.
            </WarningNotice>
          )}

          {showMissingEmbeddingModelWarning && (
            <WarningNotice id="ai-embed-model-missing-warning">
              Set an embedding model, or semantic search will stay off.
            </WarningNotice>
          )}

          {showNotEmbeddingModelWarning && (
            <WarningNotice id="ai-embed-model-warning">
              This doesn&apos;t look like an embedding model.
            </WarningNotice>
          )}

          {isCustomEmbeddingModel && hasEmbeddingModelOptions && (
            <button
              type="button"
              className="settings-text-button"
              onClick={() => setIsCustomEmbeddingModel(false)}
            >
              Choose from the model list instead
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
