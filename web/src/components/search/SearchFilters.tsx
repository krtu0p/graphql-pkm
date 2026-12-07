import { useRef, type KeyboardEvent } from 'react';
import type { SearchMode } from '../../hooks/useAiSearch';

export interface SearchFiltersProps {
  activeMode: SearchMode;
  isAiUnavailable: boolean;
  onSelectMode: (mode: SearchMode) => void;
}

interface SearchModeOption {
  id: SearchMode;
  label: string;
  description: string;
  requiresAi: boolean;
}

const SEARCH_MODES: SearchModeOption[] = [
  {
    id: 'smart',
    label: 'Smart Search',
    description:
      'AI synthesis with explanation, knowledge gaps, and suggested connections.',
    requiresAi: true,
  },
  {
    id: 'hybrid',
    label: 'Hybrid',
    description:
      'Combines exact keyword matches with conceptual semantic similarity.',
    requiresAi: true,
  },
  {
    id: 'semantic',
    label: 'Semantic',
    description: 'Finds conceptually related notes using vector embeddings.',
    requiresAi: true,
  },
  {
    id: 'keyword',
    label: 'Keyword',
    description: 'Fast exact-text matching across note titles, bodies, and tags.',
    requiresAi: false,
  },
];

export function SearchFilters({
  activeMode,
  isAiUnavailable,
  onSelectMode,
}: SearchFiltersProps) {
  const tabRefs = useRef<Record<SearchMode, HTMLButtonElement | null>>({
    smart: null,
    hybrid: null,
    semantic: null,
    keyword: null,
  });

  const currentMeta =
    SEARCH_MODES.find((m) => m.id === activeMode) ?? SEARCH_MODES[3];

  const enabledModes = SEARCH_MODES.filter(
    (option) => !(isAiUnavailable && option.requiresAi),
  );

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentMode: SearchMode,
  ) => {
    if (enabledModes.length <= 1) return;
    const currentIndex = enabledModes.findIndex((m) => m.id === currentMode);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % enabledModes.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + enabledModes.length) % enabledModes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = enabledModes.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const targetMode = enabledModes[nextIndex].id;
      tabRefs.current[targetMode]?.focus();
      onSelectMode(targetMode);
    }
  };

  return (
    <div className="search-filters-panel">
      <div className="search-mode-tabs" role="tablist" aria-label="Search mode">
        {SEARCH_MODES.map((option) => {
          const isSelected = activeMode === option.id;
          const isDisabled = isAiUnavailable && option.requiresAi;

          return (
            <button
              key={option.id}
              ref={(el) => {
                tabRefs.current[option.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={isDisabled}
              className={`search-mode-tab ${isSelected ? 'is-active' : ''}`}
              onClick={() => onSelectMode(option.id)}
              onKeyDown={(event) => handleTabKeyDown(event, option.id)}
              title={
                isDisabled
                  ? 'Unavailable while AI is offline or disabled'
                  : option.description
              }
            >
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      <p className="search-mode-caption">{currentMeta.description}</p>
    </div>
  );
}
