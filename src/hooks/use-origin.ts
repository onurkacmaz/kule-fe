import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The page's origin on the client, an empty string while rendering on the server. */
export function useOrigin(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
}
