import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCheckRelationship } from '../lib/graphql';

export function useRelationshipCheck(
  onDetectedAiDisabled?: (reason: string) => void,
) {
  const [noteIdA, setNoteIdAState] = useState('');
  const [noteIdB, setNoteIdBState] = useState('');
  const [comparedLabel, setComparedLabel] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const lastPairRef = useRef<{ idA: string; idB: string; label?: string } | null>(
    null,
  );

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const clearResult = useCallback(() => {
    controllerRef.current?.abort();
    requestIdRef.current += 1;
    setIsChecking(false);
    setAnalysis(null);
    setErrorMessage(null);
    setComparedLabel(null);
  }, []);

  const setNoteIdA = useCallback(
    (nextId: string) => {
      setNoteIdAState(nextId);
      if (nextId && nextId === noteIdB) {
        setNoteIdBState('');
      }
      clearResult();
    },
    [clearResult, noteIdB],
  );

  const setNoteIdB = useCallback(
    (nextId: string) => {
      setNoteIdBState(nextId);
      clearResult();
    },
    [clearResult],
  );

  const checkPair = useCallback(
    async (idA: string, idB: string, label?: string) => {
      if (!idA || !idB || idA === idB) return;

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      lastPairRef.current = { idA, idB, label };

      setIsChecking(true);
      setErrorMessage(null);
      setAnalysis(null);
      setComparedLabel(label ?? null);

      try {
        const response = await fetchCheckRelationship(idA, idB, controller.signal);
        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return;
        }
        if (response.toLowerCase().includes('ai features are disabled')) {
          onDetectedAiDisabled?.(
            'AI features are disabled. Turn AI on in Settings to check note relationships.',
          );
          setErrorMessage(
            'AI features are disabled. Turn AI on in Settings to check note relationships.',
          );
          return;
        }
        setAnalysis(response);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to check relationship between notes.';
        setErrorMessage(msg);
      } finally {
        if (!controller.signal.aborted && requestIdRef.current === requestId) {
          setIsChecking(false);
        }
      }
    },
    [onDetectedAiDisabled],
  );

  const checkRelationship = useCallback(async () => {
    await checkPair(noteIdA, noteIdB);
  }, [checkPair, noteIdA, noteIdB]);

  const retryLastCheck = useCallback(async () => {
    const last = lastPairRef.current;
    if (!last) return;
    await checkPair(last.idA, last.idB, last.label);
  }, [checkPair]);

  return {
    noteIdA,
    setNoteIdA,
    noteIdB,
    setNoteIdB,
    comparedLabel,
    analysis,
    isChecking,
    errorMessage,
    checkRelationship,
    checkPair,
    retryLastCheck,
    clearResult,
  };
}
