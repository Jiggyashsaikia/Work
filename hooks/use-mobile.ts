'use client';
import { useSyncExternalStore } from 'react';
const query = '(max-width: 760px)';
const subscribe = (callback: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener('change', callback);
  return () => m.removeEventListener('change', callback);
};
export function useMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
