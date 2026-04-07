import { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';

type UseLocalStorageDraftInput = {
  storageKey: string | null;
  initialValue?: string;
};

type StoredDraft = {
  value: string;
  savedAt: string;
};

const parseStoredDraft = (raw: string | null): StoredDraft | null => {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (typeof parsed.value !== 'string') {
      return null;
    }

    return {
      value: parsed.value,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const useLocalStorageDraft = ({
  storageKey,
  initialValue = '',
}: UseLocalStorageDraftInput): {
  value: string;
  setValue: Dispatch<SetStateAction<string>>;
  clearDraft: () => void;
  lastSavedAt: string | null;
  restoredFromDraft: boolean;
} => {
  const [value, setValue] = useState(initialValue);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const hydratedKeyRef = useRef<string | null>(null);
  const skipPersistRef = useRef(false);

  useEffect(() => {
    if (!storageKey) {
      hydratedKeyRef.current = null;
      setValue(initialValue);
      setLastSavedAt(null);
      setRestoredFromDraft(false);
      return;
    }

    if (hydratedKeyRef.current === storageKey) {
      return;
    }

    hydratedKeyRef.current = storageKey;
    skipPersistRef.current = true;
    const stored = parseStoredDraft(window.localStorage.getItem(storageKey));

    if (stored) {
      setValue(stored.value);
      setLastSavedAt(stored.savedAt);
      setRestoredFromDraft(true);
      return;
    }

    setValue(initialValue);
    setLastSavedAt(null);
    setRestoredFromDraft(false);
  }, [initialValue, storageKey]);

  useEffect(() => {
    if (!storageKey) {
      return;
    }

    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (!value.trim()) {
        window.localStorage.removeItem(storageKey);
        setLastSavedAt(null);
        return;
      }

      const savedAt = new Date().toISOString();
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          value,
          savedAt,
        } satisfies StoredDraft),
      );
      setLastSavedAt(savedAt);
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [storageKey, value]);

  const clearDraft = useCallback(() => {
    if (!storageKey) {
      return;
    }

    window.localStorage.removeItem(storageKey);
    setLastSavedAt(null);
    setRestoredFromDraft(false);
  }, [storageKey]);

  return useMemo(
    () => ({
      value,
      setValue,
      clearDraft,
      lastSavedAt,
      restoredFromDraft,
    }),
    [clearDraft, lastSavedAt, restoredFromDraft, value],
  );
};
