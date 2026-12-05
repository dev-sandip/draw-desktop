import { useEffect, useRef, useState } from "react";
import { ask, message, open } from "@tauri-apps/plugin-dialog";
import { basename } from "@tauri-apps/api/path";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { createTLStore, parseTldrawJsonFile, type Editor } from "tldraw";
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
  onWorkspaceChange: () => void,
) {
  const editorRef = useRef<Editor | null>(null);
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
      onWorkspaceChange();
    } catch (error) {
      console.error(error);
      await message("Could not use that folder.", { kind: "error" });
    }
  }
  async function createWorkspace() {
    const input = await askText("Workspace name");
    const name = input ? sanitizeName(input) : "";
    if (!name) return;

    setWorkspaces((items) =>
      items.includes(name) ? items : [...items, name].sort(),
    );
    setActiveWorkspace(name);
    onWorkspaceChange();
  }

  function switchWorkspace(name: string) {
    setActiveWorkspace(name);
    onWorkspaceChange();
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
    const editor = editorRef.current;
    if (!folder || !editor) return;

    try {
      const file = await open({
        title: "Open drawing",
        filters: [{ name: "tldraw drawing", extensions: ["json", "tldr"] }],
      });
      if (typeof file !== "string") return;

      const filename = await basename(file);
      const existing = await listWorkspaces(folder);
      const fileNameWithoutExtension = filename.replace(
        /(?:\.tldraw\.json|\.json|\.tldr)$/i,
        "",
      );
      if (
        existing.includes(fileNameWithoutExtension) &&
        file === (await join(folder, `${fileNameWithoutExtension}.tldraw.json`))
      ) {
        await flushWorkspace();
        switchWorkspace(fileNameWithoutExtension);
        return;
      }

      const json = await readTextFile(file);
      const data = JSON.parse(json);
      const schema = editor.store.schema;
      // Draw snapshots and standard .tldr files use different document layouts
      const result = data?.document?.store && data.document.schema
        ? { ok: true as const, value: createTLStore({ schema, snapshot: data }) }
        : parseTldrawJsonFile({ json, schema });
      if (!result.ok) throw new Error(result.error.type);
      const parsed = result.value;
      let snapshot;
      try {
        snapshot = { document: parsed.getStoreSnapshot(), session: data.session };
      } finally {
        parsed.dispose();
      }

      const base = sanitizeName(fileNameWithoutExtension) || DEFAULT_NAME;
      const takenNames = new Set(
        [...existing, ...workspaces].map((name) => name.toLowerCase()),
      );
      let name = base;
      for (let suffix = 2; takenNames.has(name.toLowerCase()); suffix++) {
        name = `${base} (${suffix})`;
      }

      if (editorRef.current !== editor) return;
      await flushWorkspace();
      await writeWorkspace(folder, name, JSON.stringify(snapshot), true);
      setWorkspaces((items) => [...new Set([...items, ...existing, name])].sort());
      switchWorkspace(name);
    } catch (error) {
      console.error(error);
      await message("Could not open the tldraw drawing.", {
        kind: "error",
      });
    }
  }

  return {
    ready, folder, lastFolder, workspaces, activeWorkspace, editorRef, flushRef,
    chooseFolder, createWorkspace, switchWorkspace, renameWorkspace, deleteWorkspace, openDrawing,
  };
}
