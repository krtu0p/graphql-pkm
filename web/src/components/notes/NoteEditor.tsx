import { useEffect, useRef } from 'react';

export interface NoteEditorProps {
  content: string;
  onChange: (nextContent: string) => void;
  disabled?: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function NoteEditor({
  content,
  onChange,
  disabled = false,
  textareaRef: externalRef,
}: NoteEditorProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const activeRef = externalRef ?? internalRef;

  useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 360)}px`;
  }, [content, activeRef]);

  return (
    <div className="note-editor-canvas">
      <label htmlFor="note-editor-body" className="sr-only">
        Note Content
      </label>
      <textarea
        ref={activeRef}
        id="note-editor-body"
        className="note-editor-textarea"
        value={content}
        disabled={disabled}
        placeholder="Begin writing your note…"
        onChange={(event) => onChange(event.target.value)}
        rows={14}
      />
    </div>
  );
}
