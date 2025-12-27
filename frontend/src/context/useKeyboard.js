import { useContext, useEffect } from 'react';
import { KeyboardCtx } from './KeyboardProvider';

/**
 * Registers the given handler while the component is mounted.
 * handler must have the shape { onKey: (KeyboardEvent) => boolean }
 */
export function useKeyboard(handler) {
  const register = useContext(KeyboardCtx);

  useEffect(() => {
    register(handler);
    return () => register(null); // unregister on unmount
  }, [handler, register]);
}
