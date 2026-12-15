import { AsyncLocalStorage } from 'node:async_hooks';

export const runtimeStorage = new AsyncLocalStorage();

export function isWorkerRuntime() {
  return (
    globalThis.__PROPERTYCARE_WORKER__ === true ||
    typeof globalThis.WebSocketPair !== 'undefined'
  );
}
