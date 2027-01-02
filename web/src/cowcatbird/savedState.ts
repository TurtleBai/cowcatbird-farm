import { createJSONStorage } from "zustand/middleware";

import { createMemoryStorage, resolveStorage } from "../lib/storage";

/** Where our own stores keep things on this computer, or only for now when storage is blocked. */
export const onThisComputer = <State>() =>
  createJSONStorage<State>(() => {
    try {
      return resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined);
    } catch {
      return createMemoryStorage();
    }
  });
