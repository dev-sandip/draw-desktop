// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Workspace selection, file lifecycle, and drawing import

import { useEffect, useRef, useState } from "react";
import { ask, message, open } from "@tauri-apps/plugin-dialog";
import { basename, dirname } from "@tauri-apps/api/path";
import { readTextFile } from "@tauri-apps/plugin-fs";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { readScene, serializeScene } from "../canvas/scene";
import {
  deleteWorkspaceFile,
  folderIsUsable,
  getSetting,
  join,
  listWorkspaces,
  pickFolder,
  renameWorkspaceFile,
  sanitizeName,
  setSetting,
  writeWorkspace,
  WORKSPACE_EXTENSION,
} from "../storage";

const DEFAULT_NAME = "My canvas";

async function getFolderSelection(path: string) {
  const names = await listWorkspaces(path);
  const workspaces = names.length ? names : [DEFAULT_NAME];
  const saved = await getSetting<string>("activeWorkspace");
  const activeWorkspace = saved && workspaces.includes(saved) ? saved : workspaces[0];
  return { workspaces, activeWorkspace };
}

export function useWorkspaces(
  askText: (title: string, value?: string) => Promise<string | null>,
) {
  const editorRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const flushWorkspace = () => flushRef.current();

  const [ready, setReady] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [lastFolder, setLastFolder] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<string[]>([DEFAULT_NAME]);
  const [activeWorkspace, setActiveWorkspace] = useState(DEFAULT_NAME);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const saved = await getSetting<string>("folder");
        if (cancelled || !saved) return;
        // Retain the saved path so setup can show it if Draw can no longer read the folder
        setLastFolder(saved);
        if (!(await folderIsUsable(saved))) return;

        const selection = await getFolderSelection(saved);
        if (cancelled) return;
        setWorkspaces(selection.workspaces);
        setActiveWorkspace(selection.activeWorkspace);
        setFolder(saved);
      } catch (error) {
        console.error("Startup failed:", error);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (folder) {
      void setSetting("activeWorkspace", activeWorkspace).catch((error) => {
        console.error("Could not save the active workspace:", error);
      });
    }
  }, [activeWorkspace, folder]);

  async function chooseFolder() {
    try {
      const picked = await pickFolder();
      if (!picked) return;
      await flushWorkspace();
      const selection = await getFolderSelection(picked);
      await setSetting("folder", picked);
      setWorkspaces(selection.workspaces);
      setActiveWorkspace(selection.activeWorkspace);
      setFolder(picked);
    } catch (error) {
      console.error(error);
      await message("Could not use that folder.", { kind: "error" });
    }
  }
  async function createWorkspace() {
    const input = await askText("Workspace name");
    const name = input ? sanitizeName(input) : "";
    if (!name) return;

    try {
      await flushWorkspace();
      setWorkspaces((items) => items.includes(name) ? items : [...items, name].sort());
      setActiveWorkspace(name);
    } catch {
      await message("Could not save the current workspace.", { kind: "error" });
    }
  }

  async function switchWorkspace(name: string) {
    try {
      await flushWorkspace();
      setActiveWorkspace(name);
    } catch {
      await message("Could not save the current workspace.", { kind: "error" });
    }
  }

  async function renameWorkspace() {
    if (!folder) return;

    const input = await askText("Rename workspace", activeWorkspace);
    const name = input ? sanitizeName(input) : "";
    if (!name || name === activeWorkspace) return;

    if (workspaces.includes(name)) {
      await message("A workspace with that name already exists.", {
        kind: "error",
      });
      return;
    }

    try {
      await flushWorkspace();
      // Move the file only after flushing edits that still point to its old path
      await renameWorkspaceFile(folder, activeWorkspace, name);
      setWorkspaces((items) =>
        items.map((w) => (w === activeWorkspace ? name : w)).sort(),
      );
      setActiveWorkspace(name);
    } catch (error) {
      console.error(error);
      await message("Could not rename the file.", { kind: "error" });
    }
  }

  async function deleteWorkspace() {
    if (!folder) return;

    if (workspaces.length <= 1) {
      await message("You need to keep at least one workspace.");
      return;
    }

    const confirmed = await ask(
      `Delete "${activeWorkspace}"? This cannot be undone.`,
      {
        title: "Delete workspace",
        kind: "warning",
      },
    );
    if (!confirmed) return;

    try {
      await flushWorkspace();
      await deleteWorkspaceFile(folder, activeWorkspace);
      const remaining = workspaces.filter((w) => w !== activeWorkspace);
      setWorkspaces(remaining);
      setActiveWorkspace(remaining[0]);
    } catch (error) {
      console.error(error);
      await message("Could not delete the file.", { kind: "error" });
    }
  }

  async function openDrawing() {
    if (!folder) return;

    try {
      const file = await open({
        title: "Open drawing",
        filters: [{ name: "Drawings", extensions: ["excalidraw", "json", "tldr"] }],
      });
      if (typeof file !== "string") return;

      const filename = await basename(file);
      const existing = await listWorkspaces(folder);
      const fileNameWithoutExtension = filename.replace(
        /(?:\.excalidraw|\.tldraw\.json|\.json|\.tldr)$/i,
        "",
      );
      if (
        existing.includes(fileNameWithoutExtension) &&
        file === (await join(folder, `${fileNameWithoutExtension}${WORKSPACE_EXTENSION}`))
      ) {
        await switchWorkspace(fileNameWithoutExtension);
        return;
      }

      const source = await readTextFile(file);
      const data = JSON.parse(source);
      let json: string;
      if (data?.type === "excalidraw") {
        const parsed = await readScene(source);
        json = serializeScene(parsed.elements ?? [], parsed.appState ?? {}, parsed.files ?? {});
      } else {
        const { importTldraw } = await import("../canvas/importTldraw");
        const converted = await importTldraw(data, await dirname(file));
        const details = [
          "This will create an Excalidraw copy of your tldraw drawing. Fonts and styling may change.",
          converted.pageCount > 1 ? "Pages will be arranged side by side." : "",
          converted.unsupported.length ? `Simplified or skipped: ${converted.unsupported.join(", ")}.` : "",
        ].filter(Boolean).join("\n");
        if (!await ask(details, { title: "Import tldraw drawing" })) return;
        json = converted.json;
      }

      const base = sanitizeName(fileNameWithoutExtension) || DEFAULT_NAME;
      // Compare names case-insensitively so imported copies also work on case-insensitive volumes
      const takenNames = new Set(
        [...existing, ...workspaces].map((name) => name.toLowerCase()),
      );
      let name = base;
      for (let suffix = 2; takenNames.has(name.toLowerCase()); suffix++) {
        name = `${base} (${suffix})`;
      }

      await flushWorkspace();
      await writeWorkspace(folder, name, json, true);
      setWorkspaces((items) => [...new Set([...items, ...existing, name])].sort());
      await switchWorkspace(name);
    } catch (error) {
      console.error(error);
      await message("Could not open the drawing.", {
        kind: "error",
      });
    }
  }

  return {
    ready, folder, lastFolder, workspaces, activeWorkspace, editorRef, flushRef,
    chooseFolder, createWorkspace, switchWorkspace, renameWorkspace, deleteWorkspace, openDrawing,
  };
}
