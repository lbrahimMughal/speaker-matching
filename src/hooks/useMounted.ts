"use client";

import { useSyncExternalStore } from "react";

function noop(): void {
  // This snapshot has no external source; it only flips after hydration.
}

function subscribe(): () => void {
  return noop;
}

function getSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
