import type { ApiKeyMode } from '../../hooks/useAiSettings';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { KeyIcon } from './AiSettingsIcons';

export interface AiApiKeyFieldProps {
  apiKey: string;
  apiKeyMode: ApiKeyMode;
  hasSavedApiKey: boolean;
  savedApiKeyApplies: boolean;
  isOllama: boolean;
  isDisabled: boolean;
  onApiKeyChange: (value: string) => void;
  onClearApiKey: () => void;
  onUndoClearApiKey: () => void;
}

export function AiApiKeyField({
  apiKey,
  apiKeyMode,
  hasSavedApiKey,
  savedApiKeyApplies,
  isOllama,
  isDisabled,
  onApiKeyChange,
  onClearApiKey,
  onUndoClearApiKey,
}: AiApiKeyFieldProps) {
  if (isOllama) {
    return (
      <p className="settings-hint">
        Ollama runs on this computer and does not require an API key.
      </p>
    );
  }

  const needsApiKeyForProvider =
    hasSavedApiKey &&
    !savedApiKeyApplies &&
    apiKeyMode === 'keep' &&
    apiKey.trim().length === 0;

  return (
    <div className="settings-field">
      <label htmlFor="ai-api-key" className="input-label">
        API key
      </label>
      <div className="settings-key-row">
        <Input
          id="ai-api-key"
          type="password"
          value={apiKey}
          onChange={(event) => onApiKeyChange(event.target.value)}
          placeholder={
            needsApiKeyForProvider
              ? 'Enter an API key for this provider'
              : hasSavedApiKey
                ? 'Enter a new key to replace the saved key'
                : 'Enter an API key'
          }
          autoComplete="off"
          spellCheck={false}
          disabled={isDisabled}
        />
        {hasSavedApiKey && apiKeyMode !== 'clear' && (
          <Button variant="secondary" onClick={onClearApiKey} disabled={isDisabled}>
            Clear
          </Button>
        )}
        {apiKeyMode === 'clear' && (
          <Button variant="secondary" onClick={onUndoClearApiKey} disabled={isDisabled}>
            Keep saved key
          </Button>
        )}
      </div>

      {apiKeyMode === 'clear' ? (
        <p className="settings-key-status" role="status">
          The saved key will be removed when you save.
        </p>
      ) : needsApiKeyForProvider ? (
        <p className="settings-key-status">
          <KeyIcon />
          <span>Enter an API key for this provider.</span>
        </p>
      ) : hasSavedApiKey ? (
        <p className="settings-key-status">
          <KeyIcon />
          <span>
            Key saved
            {apiKeyMode === 'replace'
              ? ' — a new key will replace it when you save.'
              : '.'}
          </span>
        </p>
      ) : apiKeyMode === 'replace' ? (
        <p className="settings-key-status">
          <KeyIcon />
          <span>A new key will be saved with these settings.</span>
        </p>
      ) : (
        <p className="settings-hint">No key saved yet.</p>
      )}
    </div>
  );
}
