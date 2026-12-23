"use client";

import { useCallback, useState } from "react";

export function useSelection() {
  const [selectedSlots, updateSelectedSlots] = useState<Set<number>>(new Set());

  const clearSelection = useCallback(() => {
    updateSelectedSlots(new Set());
  }, []);

  const toggleSlot = useCallback((slot: number) => {
    updateSelectedSlots((previous) => {
      const next = new Set(previous);
      if (next.has(slot)) {
        next.delete(slot);
      } else {
        next.add(slot);
      }
      return next;
    });
  }, []);

  return { selectedSlots, clearSelection, toggleSlot, updateSelectedSlots };
}
