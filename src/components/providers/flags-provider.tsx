"use client";

import { createContext, useContext } from "react";

import { FLAG_DEFAULTS, type FlagKey, type Flags } from "@/lib/flags";

// Outside a provider every flag keeps its default.
const FlagsContext = createContext<Flags>(FLAG_DEFAULTS);

/** Hands the flags evaluated on the server to the client components below. */
export function FlagsProvider({ flags, children }: { flags: Flags; children: React.ReactNode }) {
  return <FlagsContext value={flags}>{children}</FlagsContext>;
}

export function useFlag<K extends FlagKey>(key: K): Flags[K] {
  return useContext(FlagsContext)[key];
}
