import { useCallback, useState } from 'react';
import { fetchCheckRelationship } from '../lib/graphql';
import { isAiConnectionErrorMessage } from '../lib/utils/aiStatus';

export function useRelationshipCheck(onDetectedAiUnavailable: (reason: string) => void) {
  const [noteIdA, setNoteIdA] = useState('');
  const [noteIdB, setNoteIdB] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkRelationship = useCallback(async () => {
    if (!noteIdA || !noteIdB || noteIdA === noteIdB) return;

    setIsChecking(true);
    setErrorMessage(null);
    setAnalysis(null);

    try {
      const response = await fetchCheckRelationship(noteIdA, noteIdB);
      if (response.toLowerCase().includes('ai features are disabled')) {
        onDetectedAiUnavailable(
          'AI features are disabled. Switched search to keyword mode.',
        );
        return;
      }
      setAnalysis(response);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to check relationship between notes.';
      if (isAiConnectionErrorMessage(msg)) {
        onDetectedAiUnavailable(
          'AI relationship analysis is currently unavailable. Switched to keyword search.',
        );
        return;
      }
      setErrorMessage(msg);
    } finally {
      setIsChecking(false);
    }
  }, [noteIdA, noteIdB, onDetectedAiUnavailable]);

  return {
    noteIdA,
    setNoteIdA,
    noteIdB,
    setNoteIdB,
    analysis,
    isChecking,
    errorMessage,
    checkRelationship,
  };
}
