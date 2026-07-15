import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Dispatch, type SetStateAction, useCallback, useEffect, useRef, useState } from 'react';

type StorageEnvelope = { version: number; data: unknown };
const subscribers = new Map<string, Set<(value: unknown) => void>>();
const writeQueues = new Map<string, Promise<void>>();
const revisions = new Map<string, number>();
const valueCache = new Map<string, unknown>();

export async function clearPersistentData(keys: readonly string[]) {
  await Promise.all(keys.map((key) => writeQueues.get(key)?.catch(() => undefined)));
  keys.forEach((key) => {
    revisions.set(key, (revisions.get(key) ?? 0) + 1);
    valueCache.delete(key);
  });
  await AsyncStorage.multiRemove([...keys]);
}

function unwrapStoredValue(value: unknown) {
  if (value && typeof value === 'object' && 'version' in value && 'data' in value) {
    return (value as StorageEnvelope).data;
  }
  return value;
}

export function usePersistentState<T>(
  key: string,
  initialValue: T,
  migrate?: (stored: unknown) => T,
): [T, Dispatch<SetStateAction<T>>, boolean, string | null, () => void] {
  const hasCachedValue = valueCache.has(key);
  const [value, setValue] = useState(() => hasCachedValue ? valueCache.get(key) as T : initialValue);
  const [hydrated, setHydrated] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [writeAttempt, setWriteAttempt] = useState(0);
  const valueRef = useRef(value);
  const skipNextWriteRef = useRef(hasCachedValue);
  const localRevisionRef = useRef<number | null>(null);

  useEffect(() => {
    const listener = (nextValue: unknown) => {
      const next = nextValue as T;
      if (Object.is(next, valueRef.current)) return;
      valueCache.set(key, next);
      valueRef.current = next;
      localRevisionRef.current = null;
      skipNextWriteRef.current = true;
      setValue(next);
    };
    const keySubscribers = subscribers.get(key) ?? new Set();
    keySubscribers.add(listener);
    subscribers.set(key, keySubscribers);
    return () => {
      keySubscribers.delete(listener);
      if (!keySubscribers.size) subscribers.delete(key);
    };
  }, [key]);

  useEffect(() => {
    const revisionAtStart = revisions.get(key) ?? 0;
    AsyncStorage.getItem(key)
      .then((stored) => {
        const currentRevision = revisions.get(key) ?? 0;
        if (valueCache.has(key)) {
          const next = valueCache.get(key) as T;
          valueRef.current = next;
          skipNextWriteRef.current = localRevisionRef.current !== currentRevision;
          setValue(next);
        } else if (stored !== null && currentRevision === revisionAtStart) {
          const parsed = unwrapStoredValue(JSON.parse(stored));
          const next = migrate ? migrate(parsed) : parsed as T;
          valueCache.set(key, next);
          valueRef.current = next;
          setValue(next);
        } else if (currentRevision === revisionAtStart) {
          valueCache.set(key, valueRef.current);
        } else {
          skipNextWriteRef.current = true;
        }
        setStorageReady(true);
      })
      .catch(() => setStorageError('Gespeicherte Daten konnten nicht geladen werden.'))
      .finally(() => setHydrated(true));
  }, [key, migrate]);

  useEffect(() => {
    if (!hydrated || !storageReady) return;
    if (skipNextWriteRef.current) {
      skipNextWriteRef.current = false;
      return;
    }
    const previousWrite = writeQueues.get(key) ?? Promise.resolve();
    const nextWrite = previousWrite
      .catch(() => undefined)
      .then(() => AsyncStorage.setItem(key, JSON.stringify({ version: 2, data: value })));
    writeQueues.set(key, nextWrite);
    nextWrite
      .then(() => {
        localRevisionRef.current = null;
        setStorageError(null);
      })
      .catch(() => setStorageError('Änderungen konnten nicht dauerhaft gespeichert werden.'));
  }, [hydrated, key, storageReady, value, writeAttempt]);

  const setPersistentValue: Dispatch<SetStateAction<T>> = useCallback((action) => {
    const current = valueRef.current;
    const next = typeof action === 'function' ? (action as (previous: T) => T)(current) : action;
    if (Object.is(next, current)) return;
    valueRef.current = next;
    skipNextWriteRef.current = false;
    const revision = (revisions.get(key) ?? 0) + 1;
    revisions.set(key, revision);
    localRevisionRef.current = revision;
    valueCache.set(key, next);
    setValue(next);
    Promise.resolve().then(() => subscribers.get(key)?.forEach((listener) => listener(next)));
  }, [key]);

  const retryWrite = useCallback(() => {
    if (!hydrated || !storageReady) return;
    skipNextWriteRef.current = false;
    setWriteAttempt((attempt) => attempt + 1);
  }, [hydrated, storageReady]);

  return [value, setPersistentValue, hydrated, storageError, retryWrite];
}
