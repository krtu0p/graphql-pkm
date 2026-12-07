import { useState } from 'react';
import { Button } from '../common/Button';
import { ErrorState } from '../common/ErrorState';
import { Input } from '../common/Input';

export interface AiModelFieldProps {
  model: string;
  models: string[];
  modelsError: string | null;
  hasLoadedModels: boolean;
  isLoadingModels: boolean;
  isSaving: boolean;
  isLoading: boolean;
  onModelChange: (model: string) => void;
  onLoadModels: () => void;
}

export function AiModelField({
  model,
  models,
  modelsError,
  hasLoadedModels,
  isLoadingModels,
  isSaving,
  isLoading,
  onModelChange,
  onLoadModels,
}: AiModelFieldProps) {
  const [isCustomModel, setIsCustomModel] = useState(false);
  const hasModelOptions = models.length > 0 && !modelsError;
  const showModelSelect = hasModelOptions && !isCustomModel;
  const modelFieldId = showModelSelect ? 'ai-model-select' : 'ai-model-input';

  const handleSelectChange = (value: string) => {
    if (value === '__custom__') {
      setIsCustomModel(true);
      return;
    }
    setIsCustomModel(false);
    onModelChange(value);
  };

  return (
    <div className="settings-field">
      <div className="settings-label-row">
        <label htmlFor={modelFieldId} className="input-label">
          Model
        </label>
        <Button
          variant="secondary"
          onClick={onLoadModels}
          disabled={isSaving || isLoadingModels}
        >
          {isLoadingModels ? 'Loading models…' : 'Load models'}
        </Button>
      </div>

      {modelsError && (
        <ErrorState
          title="Models could not be loaded"
          message={modelsError}
          onRetry={onLoadModels}
        />
      )}

      {showModelSelect ? (
        <select
          id="ai-model-select"
          className="select-input"
          value={model}
          onChange={(event) => handleSelectChange(event.target.value)}
          disabled={isSaving || isLoading}
        >
          <option value="">Select a model…</option>
          {model && !models.includes(model) && (
            <option value={model}>{model} (current)</option>
          )}
          {models.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
          <option value="__custom__">Custom model…</option>
        </select>
      ) : (
        <Input
          id="ai-model-input"
          value={model}
          onChange={(event) => onModelChange(event.target.value)}
          placeholder="e.g. llama3.2"
          autoComplete="off"
          spellCheck={false}
          disabled={isSaving || isLoading}
        />
      )}

      {!hasModelOptions && (
        <p className="settings-hint">
          {modelsError
            ? 'You can still type the model name manually.'
            : hasLoadedModels
              ? 'No models were returned. Type the model name manually.'
              : 'Load models or type the model name manually.'}
        </p>
      )}

      {isCustomModel && hasModelOptions && (
        <button
          type="button"
          className="settings-text-button"
          onClick={() => setIsCustomModel(false)}
        >
          Choose from the model list instead
        </button>
      )}
    </div>
  );
}
