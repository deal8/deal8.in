"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "deal8_saved_deals";
const EVENT_NAME = "deal8-saved-changed";

function readSavedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useSavedDeals() {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedIds(readSavedIds());
    const sync = () => setSavedIds(readSavedIds());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggleSave = (dealId: string) => {
    const current = readSavedIds();
    const next = current.includes(dealId)
      ? current.filter((id) => id !== dealId)
      : [dealId, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSavedIds(next);
    window.dispatchEvent(new Event(EVENT_NAME));
  };

  const isSaved = (dealId: string) => savedIds.includes(dealId);

  return { savedIds, toggleSave, isSaved };
}
