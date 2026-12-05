// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Application keyboard shortcuts and command palette state

import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import type { CommandMode } from "./CommandPalette";

export function useCommandCenter(
  enabled: boolean,
  promptOpen: boolean,
  savingRef: RefObject<boolean>,
  saveDrawing: () => Promise<void>,
) {
  const [commandMode, setCommandMode] = useState<CommandMode | null>(null);
  const saveFromShortcut = useEffectEvent(saveDrawing);
  const openCommandCenter = () => setCommandMode("all");
  const closeCommandCenter = () => setCommandMode(null);

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (key === "escape") setCommandMode(null);
      if (!(event.metaKey || event.ctrlKey) || event.altKey || (key !== "k" && key !== "s")) return;

      event.preventDefault();
      if (promptOpen || event.isComposing) return;
      event.stopPropagation();
      if (event.repeat || savingRef.current) return;

      if (key === "k") {
        setCommandMode((mode) => mode === "all" ? null : "all");
      } else if (event.shiftKey) {
        setCommandMode("export");
      } else {
        setCommandMode(null);
        void saveFromShortcut();
      }
    }

    // Handle Draw shortcuts before the editor receives them
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [enabled, promptOpen, savingRef]);

  return { commandMode, openCommandCenter, closeCommandCenter };
}
