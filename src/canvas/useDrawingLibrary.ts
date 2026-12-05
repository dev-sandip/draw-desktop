// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Shared Excalidraw library persistence and file exchange

import { useCallback, useEffect, useState, useRef, type RefObject } from "react";
import { loadLibraryFromBlob, serializeLibraryAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, LibraryItems } from "@excalidraw/excalidraw/types";
import { message, open, save } from "@tauri-apps/plugin-dialog";
import { readFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { getSetting, setSetting } from "../storage";

const KEY = "drawingLibrary";

export function useDrawingLibrary(editorRef: RefObject<ExcalidrawImperativeAPI | null>) {
  const [initialItems, setInitialItems] = useState<LibraryItems>();
  const latest = useRef<LibraryItems>([]);
  const pendingWrite = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    void getSetting<LibraryItems>(KEY).then((saved) => {
      if (!cancelled) {
        latest.current = saved ?? [];
        setInitialItems(latest.current);
      }
    }).catch((error) => {
      console.error("Could not load the library:", error);
      if (!cancelled) {
        setInitialItems([]);
        void message("Could not load the drawing library.", { kind: "error" });
      }
    });
    return () => { cancelled = true; };
  }, []);

  const onLibraryChange = useCallback((next: LibraryItems) => {
    latest.current = next;
    // Serialize library writes so older snapshots cannot finish after newer changes
    pendingWrite.current = pendingWrite.current.then(() => setSetting(KEY, next)).catch((error) => {
      console.error("Could not save the library:", error);
      void message("Could not save the drawing library.", { kind: "error" });
    });
  }, []);

  const getItems = useCallback(() => latest.current, []);

  async function importLibrary() {
    const editor = editorRef.current;
    if (!editor) return;
    try {
      const path = await open({
        title: "Import Excalidraw library",
        filters: [{ name: "Excalidraw library", extensions: ["excalidrawlib"] }],
      });
      if (typeof path !== "string") return;
      const bytes = await readFile(path);
      const items = await loadLibraryFromBlob(new Blob([bytes], { type: "application/json" }));
      if (editorRef.current !== editor) return;
      await editor.updateLibrary({
        libraryItems: items,
        merge: true,
        openLibraryMenu: true,
      });
    } catch (error) {
      console.error(error);
      await message("Could not import the Excalidraw library.", { kind: "error" });
    }
  }

  async function exportLibrary() {
    if (!latest.current.length) {
      await message("The drawing library is empty.");
      return;
    }
    try {
      const path = await save({
        title: "Export drawing library",
        defaultPath: "Draw.excalidrawlib",
        filters: [{ name: "Excalidraw library", extensions: ["excalidrawlib"] }],
      });
      if (path) await writeTextFile(path, serializeLibraryAsJSON(latest.current));
    } catch (error) {
      console.error(error);
      await message("Could not export the drawing library.", { kind: "error" });
    }
  }

  return { ready: !!initialItems, getItems, onLibraryChange, importLibrary, exportLibrary };
}
