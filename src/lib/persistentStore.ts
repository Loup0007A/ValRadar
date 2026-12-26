import { useSyncExternalStore } from 'react';
import type { z } from 'zod';

export interface PersistentStore<T> {
  get: () => T;
  set: (next: T) => void;
}

/** Valeur gardée dans ce navigateur et partagée entre ses onglets. */
export function createPersistentStore<T>(key: string, schema: z.ZodType<T>, initial: T) {
  const read = (): T => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : schema.parse(JSON.parse(saved));
    } catch {
      // Stockage bloqué ou contenu abîmé : on repart de zéro.
      return initial;
    }
  };

  let value = read();
  const listeners = new Set<() => void>();
  const publish = (next: T) => {
    value = next;
    listeners.forEach((listener) => {
      listener();
    });
  };

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) publish(read());
  });

  const store: PersistentStore<T> = {
    get: () => value,
    set: (next) => {
      publish(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // La valeur reste utilisable jusqu'à la fermeture de la page.
      }
    },
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return [store, () => useSyncExternalStore(subscribe, () => value)] as const;
}
