import { useState } from 'react';
import { Dialog } from './components/common/Dialog';
import { WorkspaceLayout } from './components/layout/WorkspaceLayout';
import { useAiSearch } from './hooks/useAiSearch';
import { useAiSettings } from './hooks/useAiSettings';
import { useNotesWorkspace } from './hooks/useNotesWorkspace';
import { resolveAiStatus } from './lib/utils/aiStatus';
import { EditorPage } from './pages/EditorPage';
import { GraphPage } from './pages/GraphPage';
import { NotesPage } from './pages/NotesPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { TagsPage } from './pages/TagsPage';
import type { NavigationSection } from './types/navigation';

export function App() {
  const [activeSection, setActiveSection] = useState<NavigationSection>('notes');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');

  const aiSettings = useAiSettings();
  const settingsBaseStatus = resolveAiStatus(
    aiSettings.settings,
    aiSettings.isLoading,
    false,
  );
  const aiSearch = useAiSearch(settingsBaseStatus);
  const aiStatus = resolveAiStatus(
    aiSettings.settings,
    aiSettings.isLoading,
    aiSearch.isAiUnavailable,
  );

  const {
    notes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    backlinks,
    isLoadingNotes,
    notesError,
    enrichment,
    isLinking,
    linkError,
    notePendingDelete,
    setNotePendingDelete,
    isDeleting,
    deleteError,
    setDeleteError,
    loadNotes,
    saveNote,
    confirmDeleteNote,
    handleCreateLink,
    handleRemoveLink,
    refreshActiveNoteDetails,
    retryEnrichment,
  } = useNotesWorkspace(aiStatus);

  const handleNewNote = () => {
    setActiveNoteId(null);
    setActiveSection('editor');
  };

  const handleOpenNote = (noteId: string) => {
    setActiveNoteId(noteId);
    setActiveSection('editor');
  };

  const handleOpenTagSection = (tag: string) => {
    setSelectedTag(tag);
    setActiveSection('tags');
  };

  const handleOpenSettings = () => {
    setActiveSection('settings');
  };

  const handleConfirmDelete = async () => {
    const targetWasActive =
      notePendingDelete && notePendingDelete.id === activeNoteId;
    const deleted = await confirmDeleteNote();
    if (deleted && targetWasActive && activeSection === 'editor') {
      setActiveSection('notes');
    }
  };

  return (
    <WorkspaceLayout
      activeSection={activeSection}
      activeNote={activeNote}
      allNotes={notes}
      backlinks={backlinks}
      selectedTag={selectedTag}
      enrichment={enrichment}
      aiStatus={aiStatus}
      isLinking={isLinking}
      onSelectSection={setActiveSection}
      onSelectTagFromSidebar={handleOpenTagSection}
      onNewNote={handleNewNote}
      onSelectNote={handleOpenNote}
      onCreateLink={handleCreateLink}
      onRemoveLink={handleRemoveLink}
      onRefreshMetadata={
        activeNoteId ? () => void refreshActiveNoteDetails(activeNoteId) : undefined
      }
      onRetryEnrichment={
        activeNoteId ? () => void retryEnrichment(activeNoteId) : undefined
      }
      onOpenSettings={handleOpenSettings}
    >
      {activeSection === 'notes' && (
        <NotesPage
          notes={notes}
          activeNoteId={activeNoteId}
          selectedTag={selectedTag}
          searchQuery={librarySearchQuery}
          isLoading={isLoadingNotes}
          errorMessage={notesError}
          onSearchQueryChange={setLibrarySearchQuery}
          onSelectTag={setSelectedTag}
          onSelectNote={handleOpenNote}
          onCreateNote={handleNewNote}
          onRequestDeleteNote={setNotePendingDelete}
          onRetry={() => void loadNotes()}
        />
      )}

      {activeSection === 'editor' && (
        <EditorPage
          note={activeNote}
          allNotes={notes}
          backlinks={backlinks}
          enrichment={enrichment}
          aiStatus={aiStatus}
          isLinking={isLinking}
          linkError={linkError}
          onSaveNote={saveNote}
          onRequestDeleteNote={setNotePendingDelete}
          onSelectNote={handleOpenNote}
          onBackToNotes={() => setActiveSection('notes')}
          onCreateLink={handleCreateLink}
          onRemoveLink={handleRemoveLink}
          onRefreshMetadata={() => {
            if (activeNoteId) {
              void refreshActiveNoteDetails(activeNoteId);
            }
          }}
          onRetryEnrichment={() => {
            if (activeNoteId) {
              void retryEnrichment(activeNoteId);
            }
          }}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {activeSection === 'tags' && (
        <TagsPage
          notes={notes}
          selectedTag={selectedTag}
          activeNoteId={activeNoteId}
          isLoadingLibrary={isLoadingNotes}
          onSelectTag={setSelectedTag}
          onSelectNote={handleOpenNote}
          onCreateNote={handleNewNote}
          onRequestDeleteNote={setNotePendingDelete}
        />
      )}

      {activeSection === 'search' && (
        <SearchPage
          notes={notes}
          activeNoteId={activeNoteId}
          aiStatus={aiStatus}
          aiSearch={aiSearch}
          onSelectNote={handleOpenNote}
          onSelectTag={handleOpenTagSection}
          onCreateNote={handleNewNote}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {activeSection === 'graph' && (
        <GraphPage
          notes={notes}
          activeNoteId={activeNoteId}
          aiStatus={aiStatus}
          isLoading={isLoadingNotes}
          errorMessage={notesError}
          onFocusNote={setActiveNoteId}
          onOpenNote={handleOpenNote}
          onSelectTag={handleOpenTagSection}
          onCreateNote={handleNewNote}
          onRetry={() => void loadNotes()}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsPage
          notesCount={notes.length}
          aiSettings={aiSettings}
          onReloadLibrary={() => void loadNotes()}
          onReturnToNotes={() => setActiveSection('notes')}
          onCreateNote={handleNewNote}
          onSettingsSaved={() => {
            aiSearch.retryAiModes();
            if (activeNoteId) {
              void refreshActiveNoteDetails(activeNoteId);
            }
          }}
        />
      )}

      <Dialog
        isOpen={Boolean(notePendingDelete)}
        title="Delete Note"
        description={
          notePendingDelete
            ? `Are you sure you want to permanently delete "${notePendingDelete.title || 'Untitled Note'}"? This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete Note"
        cancelLabel="Cancel"
        isBusy={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => {
          setDeleteError(null);
          setNotePendingDelete(null);
        }}
      >
        {deleteError && (
          <p className="inline-error-text" role="alert">
            {deleteError}
          </p>
        )}
      </Dialog>
    </WorkspaceLayout>
  );
}

export default App;
