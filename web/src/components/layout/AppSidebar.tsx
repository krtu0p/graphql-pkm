import { useMemo, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { Note } from '../../lib/graphql/types';
import type { AiStatus } from '../../lib/utils/aiStatus';
import { summarizeNoteTags } from '../../lib/utils/noteFilters';
import type { NavigationSection } from '../../types/navigation';
import { PRIMARY_NAV_ITEMS, SettingsGearIcon } from './SidebarIcons';

export interface AppSidebarProps {
  activeSection: NavigationSection;
  isOpenMobile: boolean;
  isCollapsedTablet?: boolean;
  notes?: Note[];
  selectedTag?: string | null;
  aiStatus?: AiStatus;
  onSelectSection: (section: NavigationSection) => void;
  onSelectTagFromSidebar?: (tag: string) => void;
  onNewNote: () => void;
  onCloseMobile: () => void;
  onToggleTabletSidebar?: () => void;
}

const AI_STATUS_LABELS: Record<AiStatus, string> = {
  loading: 'checking…',
  on: 'on',
  off: 'off',
  unavailable: 'unavailable',
};

export function AppSidebar({
  activeSection,
  isOpenMobile,
  isCollapsedTablet = false,
  notes = [],
  selectedTag = null,
  aiStatus = 'unavailable',
  onSelectSection,
  onSelectTagFromSidebar,
  onNewNote,
  onCloseMobile,
  onToggleTabletSidebar,
}: AppSidebarProps) {
  const sidebarRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    isActive: isOpenMobile,
    containerRef: sidebarRef,
    initialFocusRef: closeBtnRef,
    onEscape: onCloseMobile,
  });

  const tagSummaries = useMemo(() => summarizeNoteTags(notes), [notes]);
  const topTags = useMemo(() => tagSummaries.slice(0, 6), [tagSummaries]);
  const totalTagCount = tagSummaries.length;

  const handleSelect = (section: NavigationSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleCreateNote = () => {
    onNewNote();
    onCloseMobile();
  };

  const handleTagShortcut = (tag: string) => {
    onSelectTagFromSidebar?.(tag);
    onCloseMobile();
  };

  const sidebarClasses = [
    'app-sidebar',
    isOpenMobile ? 'is-open' : '',
    isCollapsedTablet ? 'is-collapsed-tablet' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpenMobile ? 'is-open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        id="app-primary-sidebar"
        ref={sidebarRef}
        className={sidebarClasses}
        aria-label="Primary Sidebar"
      >
        <div className="sidebar-header">
          <button
            type="button"
            className="brand-identity"
            onClick={() => handleSelect('notes')}
            aria-label="Go to All Notes"
          >
            <span className="brand-logo" aria-hidden="true">
              F
            </span>
            <div className="brand-text">
              <span className="brand-name">Folio</span>
              <span className="brand-subtitle">Knowledge Library</span>
            </div>
          </button>

          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={() => {
              if (isOpenMobile) {
                onCloseMobile();
              } else {
                onToggleTabletSidebar?.();
              }
            }}
            aria-label="Close navigation sidebar"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </div>

        <div className="sidebar-action-area">
          <button
            type="button"
            className="btn-primary btn-full"
            onClick={handleCreateNote}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M10 4v12M4 10h12" />
            </svg>
            <span>New Note</span>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Workspace Sections">
          <span className="sidebar-section-label">Library</span>
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'notes' && activeSection === 'editor');
            const badgeCount =
              item.id === 'notes'
                ? notes.length
                : item.id === 'tags'
                  ? totalTagCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
              >
                {item.icon}
                <span className="nav-item-label">{item.label}</span>
                {badgeCount !== null && badgeCount > 0 && (
                  <span className="nav-item-count">{badgeCount}</span>
                )}
              </button>
            );
          })}

          {topTags.length > 0 && onSelectTagFromSidebar && (
            <div
              className="sidebar-tags-group"
              role="group"
              aria-label="Quick tag filters"
            >
              <span className="sidebar-section-label">Topics</span>
              {topTags.map(({ tag, count }) => {
                const isSelectedTag =
                  activeSection === 'tags' && selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`nav-item nav-tag-item ${isSelectedTag ? 'is-active' : ''}`}
                    onClick={() => handleTagShortcut(tag)}
                  >
                    <span className="nav-tag-hash" aria-hidden="true">
                      #
                    </span>
                    <span className="nav-item-label">{tag}</span>
                    <span className="nav-item-count">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div
            className={`sidebar-ai-status is-${aiStatus}`}
            role="status"
            aria-live="polite"
          >
            <span className="sidebar-ai-status-dot" aria-hidden="true" />
            <span className="sidebar-ai-status-label">AI:</span>
            <span className="sidebar-ai-status-value">{AI_STATUS_LABELS[aiStatus]}</span>
          </div>
          <button
            type="button"
            className={`nav-item ${activeSection === 'settings' ? 'is-active' : ''}`}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            onClick={() => handleSelect('settings')}
          >
            <SettingsGearIcon />
            <span className="nav-item-label">Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
}
