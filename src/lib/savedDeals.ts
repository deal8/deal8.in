"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "deal8_saved_deals";
const EVENT_NAME = "deal8-saved-changed";
const EMPTY_IDS: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_IDS;

function getSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_IDS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    const parsed = raw ? JSON.parse(raw) : EMPTY_IDS;
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_IDS;
    return cachedParsed;
  } catch {
    return EMPTY_IDS;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_IDS;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useSavedDeals() {
  const savedIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const toggleSave = (dealId: string) => {
    const current = getSnapshot();
    const next = current.includes(dealId)
      ? current.filter((id) => id !== dealId)
      : [dealId, ...current];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      cachedRaw = JSON.stringify(next);
      cachedParsed = next;
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch {
      // Ignore storage quota / private browsing errors
    }
  };

  const isSaved = (dealId: string) => savedIds.includes(dealId);

  return { savedIds, toggleSave, isSaved };
}
