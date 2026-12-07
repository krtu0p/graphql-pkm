import type { FormEvent } from 'react';
import {
  AI_PROVIDER_OPTIONS,
  type AiSettingsController,
} from '../../hooks/useAiSettings';
import { Button } from '../common/Button';
import { ErrorState } from '../common/ErrorState';
import { Input } from '../common/Input';
import { AiApiKeyField } from './AiApiKeyField';
import { AiEmbeddingSection } from './AiEmbeddingSection';
import { AiModelField } from './AiModelField';
import { CheckIcon } from './AiSettingsIcons';

export interface AiSettingsFormProps {
  controller: AiSettingsController;
  onSettingsSaved: () => void;
}

export function AiSettingsForm({
  controller,
  onSettingsSaved,
}: AiSettingsFormProps) {
  const {
    draft,
    apiKey,
    apiKeyMode,
    hasSavedApiKey,
    savedApiKeyApplies,
    isOllama,
    isLoading,
    loadError,
    isSaving,
    saveError,
    saveMessage,
    models,
    modelsError,
    hasLoadedModels,
    isLoadingModels,
    embeddingModels,
    embeddingModelsError,
    hasLoadedEmbeddingModels,
    isLoadingEmbeddingModels,
    load,
    updateDraft,
    selectProvider,
    handleApiKeyChange,
    clearApiKey,
    undoClearApiKey,
    save,
    loadModels,
    loadEmbeddingModels,
  } = controller;

  const isDisabled = isSaving || isLoading;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await save();
    if (saved) {
      onSettingsSaved();
    }
  };

  return (
    <form className="settings-form" onSubmit={(event) => void handleSubmit(event)}>
      {loadError && (
        <ErrorState
          title="AI settings could not be refreshed"
          message={loadError}
          onRetry={() => void load()}
        />
      )}

      {saveError && (
        <ErrorState title="AI settings were not saved" message={saveError} />
      )}

      {saveMessage && (
        <p className="settings-save-message" role="status">
          <CheckIcon />
          <span>{saveMessage}</span>
        </p>
      )}

      <div className="settings-toggle-row">
        <div className="settings-toggle-copy">
          <span id="ai-enabled-label" className="settings-field-label">
            Enable AI features
          </span>
          <p className="settings-hint">
            Turn AI off to keep your library fully local. Keyword search and editing keep
            working either way.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.enabled}
          aria-labelledby="ai-enabled-label"
          className={`settings-switch ${draft.enabled ? 'is-on' : ''}`}
          onClick={() => updateDraft({ enabled: !draft.enabled })}
          disabled={isDisabled}
        >
          <span className="settings-switch-thumb" aria-hidden="true" />
        </button>
      </div>

      <div className="settings-grid">
        <div className="settings-field">
          <label htmlFor="ai-provider" className="input-label">
            Provider
          </label>
          <select
            id="ai-provider"
            className="select-input"
            value={draft.provider}
            onChange={(event) => selectProvider(event.target.value)}
            disabled={isDisabled}
          >
            {AI_PROVIDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="settings-hint">
            Choosing a provider fills its default endpoint. Choose Custom to enter your
            own.
          </p>
        </div>

        <Input
          id="ai-base-url"
          label="Base URL"
          value={draft.baseUrl}
          onChange={(event) => updateDraft({ baseUrl: event.target.value })}
          placeholder="http://localhost:11434/v1"
          autoComplete="off"
          spellCheck={false}
          disabled={isDisabled}
        />
      </div>

      <AiApiKeyField
        apiKey={apiKey}
        apiKeyMode={apiKeyMode}
        hasSavedApiKey={hasSavedApiKey}
        savedApiKeyApplies={savedApiKeyApplies}
        isOllama={isOllama}
        isDisabled={isDisabled}
        onApiKeyChange={handleApiKeyChange}
        onClearApiKey={clearApiKey}
        onUndoClearApiKey={undoClearApiKey}
      />

      <AiModelField
        key={draft.provider}
        model={draft.model}
        models={models}
        modelsError={modelsError}
        hasLoadedModels={hasLoadedModels}
        isLoadingModels={isLoadingModels}
        isSaving={isSaving}
        isLoading={isLoading}
        onModelChange={(model) => updateDraft({ model })}
        onLoadModels={() => void loadModels()}
      />

      <AiEmbeddingSection
        provider={draft.provider}
        isOllama={isOllama}
        embedBaseUrl={draft.embedBaseUrl}
        embedModel={draft.embedModel}
        embeddingModels={embeddingModels}
        embeddingModelsError={embeddingModelsError}
        hasLoadedEmbeddingModels={hasLoadedEmbeddingModels}
        isLoadingEmbeddingModels={isLoadingEmbeddingModels}
        isSaving={isSaving}
        isLoading={isLoading}
        onEmbedBaseUrlChange={(embedBaseUrl) => updateDraft({ embedBaseUrl })}
        onEmbedModelChange={(embedModel) => updateDraft({ embedModel })}
        onLoadEmbeddingModels={() => void loadEmbeddingModels()}
      />

      <div className="settings-actions-row">
        <Button type="submit" disabled={isDisabled}>
          {isSaving ? 'Saving…' : 'Save AI settings'}
        </Button>
        <Button
          variant="secondary"
          onClick={() => void load()}
          disabled={isDisabled}
        >
          Reload from server
        </Button>
      </div>
    </form>
  );
}
