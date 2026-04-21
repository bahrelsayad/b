/* ══════════════════════════════════════════════════════════
   BICO — useFavorites Hook
   Manages favorite product IDs persisted in localStorage.
   ══════════════════════════════════════════════════════════ */

import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'bico_store_favorites';

function loadFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveToStorage(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // localStorage may be full or blocked — fail silently
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(loadFromStorage);

  // Sync from storage on mount (handles cross-tab updates)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setFavorites(Array.isArray(parsed) ? parsed : []);
        } catch {
          // ignore corrupt data
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      saveToStorage(next);
      return next;
    });
  }, []);

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites],
  );

  return { favorites, toggleFavorite, isFavorite };
}
