import { useSyncExternalStore } from 'react';
import { useAppStore } from './useAppStore';

const subscribe = (onChange: () => void) => useAppStore.persist.onFinishHydration(onChange);
const getSnapshot = () => useAppStore.persist.hasHydrated();

/** True once saved data has been loaded from device storage (avoids a flash of empty screens). */
export function useHydrated() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
