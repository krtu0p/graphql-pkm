import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface UseFocusTrapOptions {
  isActive: boolean;
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  restoreFocusOnDeactivate?: boolean;
  canEscape?: boolean;
  onEscape?: () => void;
}

/**
 * Traps Tab focus inside a container while active. The effect only re-runs
 * when `isActive` changes, so callers may pass inline callbacks without
 * focus jumping on every parent re-render.
 */
export function useFocusTrap({
  isActive,
  containerRef,
  initialFocusRef,
  restoreFocusOnDeactivate = false,
  canEscape = true,
  onEscape,
}: UseFocusTrapOptions): void {
  const latestRef = useRef({ initialFocusRef, canEscape, onEscape, restoreFocusOnDeactivate });
  latestRef.current = { initialFocusRef, canEscape, onEscape, restoreFocusOnDeactivate };

  useEffect(() => {
    if (!isActive) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const initialTarget = latestRef.current.initialFocusRef?.current;
    if (initialTarget) {
      initialTarget.focus();
    } else {
      containerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const { canEscape: allowEscape, onEscape: escapeHandler } = latestRef.current;
      if (event.key === 'Escape' && allowEscape && escapeHandler) {
        event.preventDefault();
        escapeHandler();
        return;
      }

      if (event.key === 'Tab' && containerRef.current) {
        const focusable =
          containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        const isOutside = !containerRef.current.contains(active);

        if (event.shiftKey && (active === first || isOutside)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || isOutside)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (latestRef.current.restoreFocusOnDeactivate && previouslyFocused?.isConnected) {
        window.requestAnimationFrame(() => previouslyFocused.focus());
      }
    };
  }, [isActive, containerRef]);
}
