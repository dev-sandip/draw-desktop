// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Workspace scene loading and debounced autosave

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { hashElementsVersion } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, ExcalidrawProps, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import { readWorkspace, writeWorkspace } from "../storage";
import { defaultDrawingFont, drawingFontTopPicks } from "./fonts";
import { DEFAULT_STROKE_COLOR, readScene, serializeScene, serializeWorkspace } from "./scene";

// Share the write queue across editor mounts so a reopened workspace sees the last autosave
let pendingWrite = Promise.resolve();

export function useWorkspaceEditor(
  folder: string,
  workspace: string,
  editorRef: RefObject<ExcalidrawImperativeAPI | null>,
  flushRef: RefObject<() => Promise<void>>,
) {
  const [scene, setScene] = useState<ExcalidrawInitialDataState>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const draft = useRef<Parameters<NonNullable<ExcalidrawProps["onChange"]>> | null>(null);
  const lastChange = useRef<{ key: string; files: NonNullable<typeof draft.current>[2] } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const lastWrite = useRef(Promise.resolve());

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const current = draft.current;
    if (!current) return lastWrite.current;
    draft.current = null;

    const write = pendingWrite.then(() =>
      writeWorkspace(folder, workspace, serializeWorkspace(...current)),
    );
    lastWrite.current = write;
    pendingWrite = write.catch((error) => {
      console.error("Autosave failed:", error);
      // Keep the failed snapshot available for retry if no newer edit or write has replaced it
      if (lastWrite.current === write) draft.current ??= current;
    });
    try {
      await write;
      setSaveFailed(false);
    } catch (error) {
      setSaveFailed(true);
      throw error;
    }
  }, [folder, workspace]);

  useEffect(() => {
    let cancelled = false;
    flushRef.current = flush;

    async function load() {
      try {
        await pendingWrite;
        if (cancelled) return;
        const json = await readWorkspace(folder, workspace);
        if (cancelled) return;
        const initial: ExcalidrawInitialDataState = json ? await readScene(json) : {
          appState: {
            theme: "dark", viewBackgroundColor: "transparent",
            currentItemStrokeColor: DEFAULT_STROKE_COLOR,
            currentItemFontFamily: defaultDrawingFont, fontTopPicks: drawingFontTopPicks,
          },
        };
        if (cancelled) return;
        if (!json) {
          const write = writeWorkspace(folder, workspace, serializeScene([], {}, {}), true);
          pendingWrite = write.catch(() => {});
          await write;
        }
        if (!cancelled) setScene(initial);
      } catch (error) {
        console.error("Could not load workspace:", error);
        if (!cancelled) setLoadFailed(true);
      }
    }

    void load();
    return () => {
      cancelled = true;
      void flush().catch(() => {});
      editorRef.current = null;
      flushRef.current = async () => {};
    };
  }, [editorRef, flush, flushRef, folder, workspace]);

  const onChange: NonNullable<ExcalidrawProps["onChange"]> = (elements, state, files) => {
    if (state.isLoading) return;
    // Track persisted scene changes so transient editor state does not restart autosave
    const key = JSON.stringify([
      hashElementsVersion(elements), elements.length, state.scrollX, state.scrollY, state.zoom.value,
      state.theme, state.viewBackgroundColor, state.gridModeEnabled, state.gridSize, state.gridStep,
      state.currentItemFontFamily, state.fontTopPicks,
    ]);
    const previous = lastChange.current;
    if (previous?.key === key && previous.files === files) return;
    lastChange.current = { key, files };
    draft.current = [elements, state, files];
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush().catch(() => {}), 600);
  };

  return { scene, loadFailed, saveFailed, onChange };
}
