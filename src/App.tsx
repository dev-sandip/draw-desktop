import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  DEFAULT_THEME,
  Tldraw,
  createTLStore,
  getSnapshot,
  loadSnapshot,
  parseTldrawJsonFile,
  type Editor,
  type TLTheme,
  type TLThemes,
} from "tldraw";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ask, message, open, save } from "@tauri-apps/plugin-dialog";
import { basename } from "@tauri-apps/api/path";
import { readFile, readTextFile, writeFile } from "@tauri-apps/plugin-fs";
import "tldraw/tldraw.css";
import "./styles.css";
import {
  deleteWorkspaceFile,
  folderIsUsable,
  getSetting,
  join,
  listWorkspaces,
  pickFolder,
  portableSnapshot,
  readWorkspace,
  renameWorkspaceFile,
  sanitizeName,
  setSetting,
  workspaceAssets,
  writeWorkspace,
} from "./storage";

type Command = {
  id: string;
  title: string;
  description: string;
  section: string;
  action: () => void | Promise<void>;
};

type TextPrompt = {
  title: string;
  value: string;
  resolve: (value: string | null) => void;
};

const LICENSE_KEY = import.meta.env.VITE_TLDRAW_LICENSE_KEY;
const DEFAULT_NAME = "My canvas";
const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
};

const quietTheme: TLTheme = {
  ...DEFAULT_THEME,
  id: "default",
  colors: {
    ...DEFAULT_THEME.colors,
    dark: {
      ...DEFAULT_THEME.colors.dark,
      background: "#050505",
      negativeSpace: "#050505",
      text: "#f4f4f5",
      solid: "#171717",
      cursor: "#ffffff",
      noteBorder: "#303030",
      selectionStroke: "#a78bfa",
      selectionFill: "#a78bfa22",
      selectedContrast: "#ffffff",
      brushStroke: "#a78bfa",
      brushFill: "#a78bfa22",
      snap: "#a78bfa",
      laser: "#fb7185",
    },
  },
};

const themes: Partial<TLThemes> = { default: quietTheme };

const SECTIONS = [
  "Workspaces",
  "Storage",
  "Appearance",
  "Display",
  "Canvas",
  "Export",
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const assets = useMemo(
    () => (folder ? workspaceAssets(folder) : undefined),
    [folder],
  );
  const [lastFolder, setLastFolder] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<string[]>([DEFAULT_NAME]);
  const [activeWorkspace, setActiveWorkspace] = useState(DEFAULT_NAME);

  const [showEditorUI, setShowEditorUI] = useState(false);
  const [commandMode, setCommandMode] = useState<"all" | "export" | null>(null);
  const [commandQuery, setCommandQuery] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [textPrompt, setTextPrompt] = useState<TextPrompt | null>(null);

  const editorRef = useRef<Editor | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const commandInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);

  // -------------------------
  // Startup: restore saved folder
  // -------------------------

  async function loadFolder(path: string) {
    let names = await listWorkspaces(path);
    if (!names.length) names = [DEFAULT_NAME];

    const savedActive = await getSetting<string>("activeWorkspace");
    await setSetting("folder", path);

    setWorkspaces(names);
    setActiveWorkspace(
      savedActive && names.includes(savedActive) ? savedActive : names[0],
    );
    setFolder(path);
  }

  useEffect(() => {
    (async () => {
      try {
        const saved = await getSetting<string>("folder");
        if (saved) {
          setLastFolder(saved);
          if (await folderIsUsable(saved)) await loadFolder(saved);
        }
      } catch (error) {
        console.error("Startup failed:", error);
      }
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (folder) void setSetting("activeWorkspace", activeWorkspace);
  }, [activeWorkspace, folder]);

  useEffect(() => {
    if (commandMode) {
      requestAnimationFrame(() => commandInputRef.current?.focus());
    } else {
      setCommandQuery("");
    }
  }, [commandMode]);

  useEffect(() => {
    if (textPrompt)
      requestAnimationFrame(() => promptInputRef.current?.select());
  }, [textPrompt]);

  const saveFromShortcut = useEffectEvent(saveDrawing);

  useEffect(() => {
    if (!ready || !folder) return;

    function handleKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        (key === "k" || key === "s")
      ) {
        event.preventDefault();
        if (textPrompt || event.isComposing) return;
        event.stopPropagation();
        if (event.repeat || savingRef.current) return;

        if (key === "k") {
          setCommandQuery("");
          setCommandMode((mode) => (mode === "all" ? null : "all"));
        } else if (event.shiftKey) {
          setCommandQuery("");
          setCommandMode("export");
        } else {
          setCommandMode(null);
          void saveFromShortcut();
        }
      }
      if (event.key === "Escape") setCommandMode(null);
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [ready, folder, textPrompt]);

  function closeCommandCenter() {
    setCommandMode(null);
  }

  function askText(title: string, value = ""): Promise<string | null> {
    return new Promise((resolve) => setTextPrompt({ title, value, resolve }));
  }

  function finishPrompt(result: string | null) {
    textPrompt?.resolve(result);
    setTextPrompt(null);
  }

  // -------------------------
  // Autosave to disk (called when the canvas mounts)
  // -------------------------

  function handleMount(editor: Editor) {
    editorRef.current = editor;

    if (!folder) return;

    const folderPath = folder;
    const name = activeWorkspace;

    let timer: number | undefined;
    let dirty = false;
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    const flush = async () => {
      window.clearTimeout(timer);
      if (!dirty) return;
      dirty = false;
      try {
        await writeWorkspace(
          folderPath,
          name,
          JSON.stringify(getSnapshot(editor.store)),
        );
      } catch (error) {
        console.error("Autosave failed:", error);
      }
    };

    flushRef.current = flush;

    (async () => {
      try {
        const text = await readWorkspace(folderPath, name);
        if (cancelled) return;

        if (text) {
          loadSnapshot(editor.store, JSON.parse(text));
        } else {
          await writeWorkspace(
            folderPath,
            name,
            JSON.stringify(getSnapshot(editor.store)),
          );
        }
      } catch (error) {
        console.error("Could not load workspace:", error);
      }

      if (cancelled) return;

      editor.user.updateUserPreferences({ colorScheme: "dark" });
      editor.updateInstanceState({ isGridMode: true });

      unlisten = editor.store.listen(
        () => {
          dirty = true;
          window.clearTimeout(timer);
          timer = window.setTimeout(flush, 600);
        },
        { scope: "document", source: "user" },
      );
    })();

    return () => {
      cancelled = true;
      unlisten?.();
      void flush();
    };
  }

  // -------------------------
  // Storage actions
  // -------------------------

  async function chooseFolder() {
    const picked = await pickFolder();
    if (!picked) return;

    try {
      await flushRef.current();
      await loadFolder(picked);
      setShowEditorUI(false);
    } catch (error) {
      console.error(error);
      await message("Could not use that folder.", { kind: "error" });
    }
  }

  async function changeFolder() {
    closeCommandCenter();
    await chooseFolder();
  }

  // -------------------------
  // Workspace actions
  // -------------------------

  async function createWorkspace() {
    closeCommandCenter();

    const input = await askText("Workspace name");
    const name = input ? sanitizeName(input) : "";
    if (!name) return;

    setWorkspaces((items) =>
      items.includes(name) ? items : [...items, name].sort(),
    );
    setActiveWorkspace(name);
    setShowEditorUI(false);
  }

  function switchWorkspace(name: string) {
    setActiveWorkspace(name);
    setShowEditorUI(false);
    closeCommandCenter();
  }

  async function renameWorkspace() {
    closeCommandCenter();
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
      await flushRef.current();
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
    closeCommandCenter();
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
      await flushRef.current();
      await deleteWorkspaceFile(folder, activeWorkspace);
      const remaining = workspaces.filter((w) => w !== activeWorkspace);
      setWorkspaces(remaining);
      setActiveWorkspace(remaining[0]);
    } catch (error) {
      console.error(error);
      await message("Could not delete the file.", { kind: "error" });
    }
  }

  // -------------------------
  // Fullscreen
  // -------------------------

  async function setFullscreen(value: boolean) {
    try {
      await getCurrentWindow().setFullscreen(value);
      setIsFullscreen(value);
    } catch (error) {
      console.error("Fullscreen failed:", error);
    }
    closeCommandCenter();
  }

  // -------------------------
  // Export / import (native dialogs)
  // -------------------------

  async function saveDrawing() {
    const editor = editorRef.current;
    if (!folder || !editor || savingRef.current) return;

    savingRef.current = true;
    try {
      const target = await save({
        title: "Save drawing",
        defaultPath: await join(folder, `${activeWorkspace}.tldraw.json`),
        filters: [{ name: "Draw drawing", extensions: ["json"] }],
      });
      if (!target || editorRef.current !== editor) return;

      await flushRef.current();
      const json = JSON.stringify(
        await portableSnapshot(folder, getSnapshot(editor.store)),
      );
      await writeFile(target, new TextEncoder().encode(json));
    } catch (error) {
      console.error("Could not save drawing:", error);
      await message("Could not save the drawing.", { kind: "error" });
    } finally {
      savingRef.current = false;
    }
  }

  async function saveBytes(
    filename: string,
    bytes: Uint8Array,
    ext: string,
    label: string,
  ) {
    const target = await save({
      defaultPath: folder ? await join(folder, filename) : filename,
      filters: [{ name: label, extensions: [ext] }],
    });
    if (target) await writeFile(target, bytes);
  }

  async function exportJSON() {
    closeCommandCenter();
    const editor = editorRef.current;
    if (!folder || !editor) return;

    try {
      const json = JSON.stringify(
        await portableSnapshot(folder, getSnapshot(editor.store)),
        null,
        2,
      );
      await saveBytes(
        `${activeWorkspace}.json`,
        new TextEncoder().encode(json),
        "json",
        "JSON",
      );
    } catch (error) {
      console.error(error);
      await message("Could not export JSON.", { kind: "error" });
    }
  }

  async function exportPNG() {
    closeCommandCenter();
    const editor = editorRef.current;
    if (!editor) return;

    try {
      const shapeIds = [...editor.getCurrentPageShapeIds()];
      const { blob } = await editor.toImage(shapeIds, {
        format: "png",
        background: true,
        darkMode: true,
        pixelRatio: 2,
      });
      await saveBytes(
        `${activeWorkspace}.png`,
        new Uint8Array(await blob.arrayBuffer()),
        "png",
        "PNG image",
      );
    } catch (error) {
      console.error(error);
      await message("Could not export PNG.", { kind: "error" });
    }
  }

  async function exportSVG() {
    closeCommandCenter();
    const editor = editorRef.current;
    if (!editor) return;

    try {
      const shapeIds = [...editor.getCurrentPageShapeIds()];
      const result = await editor.getSvgString(shapeIds, {
        background: true,
        darkMode: true,
      });

      if (!result?.svg) {
        await message("There is nothing to export.");
        return;
      }

      await saveBytes(
        `${activeWorkspace}.svg`,
        new TextEncoder().encode(result.svg),
        "svg",
        "SVG image",
      );
    } catch (error) {
      console.error(error);
      await message("Could not export SVG.", { kind: "error" });
    }
  }

  async function openDrawing() {
    closeCommandCenter();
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
        await flushRef.current();
        switchWorkspace(fileNameWithoutExtension);
        return;
      }

      const json = await readTextFile(file);
      const data = JSON.parse(json);
      const schema = editor.store.schema;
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
      await flushRef.current();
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

  async function insertImage() {
    closeCommandCenter();
    const editor = editorRef.current;
    if (!editor) return;

    try {
      const path = await open({
        title: "Insert image",
        filters: [{ name: "Images", extensions: Object.keys(IMAGE_TYPES) }],
      });
      if (typeof path !== "string") return;

      const name = await basename(path);
      const type = IMAGE_TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
      const bytes = await readFile(path);
      if (editorRef.current !== editor) return;
      await editor.putExternalContent({
        type: "files",
        files: [new File([bytes], name, { type })],
        point: editor.getViewportPageBounds().center,
      });
      if (editorRef.current === editor) editor.focus();
    } catch (error) {
      console.error(error);
      await message("Could not insert the image.", { kind: "error" });
    }
  }

  function zoomToFit() {
    editorRef.current?.zoomToFit();
    closeCommandCenter();
  }

  // -------------------------
  // Command center
  // -------------------------

  const commands: Command[] = [
    {
      id: "open-file",
      title: "Open file",
      description: "Open a tldraw JSON or .tldr drawing as a workspace",
      section: "Workspaces",
      action: openDrawing,
    },
    {
      id: "new-workspace",
      title: "Create workspace",
      description: "Start a new canvas file",
      section: "Workspaces",
      action: createWorkspace,
    },
    ...workspaces.map((name) => ({
      id: `workspace-${name}`,
      title: `Switch to ${name}`,
      description:
        name === activeWorkspace ? "Current workspace" : "Open this workspace",
      section: "Workspaces",
      action: () => switchWorkspace(name),
    })),
    {
      id: "rename-workspace",
      title: "Rename current workspace",
      description: `Rename ${activeWorkspace}`,
      section: "Workspaces",
      action: renameWorkspace,
    },
    {
      id: "delete-workspace",
      title: "Delete current workspace",
      description: "Permanently delete this file",
      section: "Workspaces",
      action: deleteWorkspace,
    },
    {
      id: "change-folder",
      title: "Change save folder",
      description: folder
        ? `Currently: ${folder}`
        : "Choose where canvases are saved",
      section: "Storage",
      action: changeFolder,
    },
    {
      id: "toggle-ui",
      title: showEditorUI ? "Hide editor tools" : "Show editor tools",
      description: "Toggle tldraw toolbar and panels",
      section: "Appearance",
      action: () => {
        setShowEditorUI((value) => !value);
        closeCommandCenter();
      },
    },
    {
      id: "fullscreen",
      title: "Full screen",
      description: "Expand the window to fill your screen",
      section: "Display",
      action: () => setFullscreen(true),
    },
    {
      id: "exit-fullscreen",
      title: "Exit full screen",
      description: "Leave fullscreen mode",
      section: "Display",
      action: () => setFullscreen(false),
    },
    {
      id: "zoom-fit",
      title: "Zoom to fit",
      description: "Fit all canvas content into view",
      section: "Canvas",
      action: zoomToFit,
    },
    {
      id: "export-png",
      title: "Export as PNG",
      description: "Save canvas as a PNG image",
      section: "Export",
      action: exportPNG,
    },
    {
      id: "export-svg",
      title: "Export as SVG",
      description: "Save canvas as an SVG image",
      section: "Export",
      action: exportSVG,
    },
    {
      id: "export-json",
      title: "Export as JSON",
      description: "Save an editable canvas snapshot",
      section: "Export",
      action: exportJSON,
    },
    {
      id: "insert-image",
      title: "Insert image",
      description: "Place an image file on the canvas",
      section: "Canvas",
      action: insertImage,
    },
  ];

  const search = commandQuery.toLowerCase().trim();
  const filteredCommands = commands.filter(
    (c) =>
      (commandMode !== "export" || c.id.startsWith("export-")) &&
      (c.title.toLowerCase().includes(search) ||
        c.description.toLowerCase().includes(search) ||
        c.section.toLowerCase().includes(search)),
  );

  // -------------------------
  // Render
  // -------------------------

  if (!ready) return <main className="canvas-shell" />;

  // First launch (or saved folder no longer reachable): ask for a folder.
  if (!folder) {
    return (
      <main className="canvas-shell">
        <div className="canvas-grid" />
        <section className="setup">
          <h1>Where should your canvases live?</h1>
          <p>
            Each workspace is saved as a file in the folder you choose. You can
            change this later from the command center (Ctrl/⌘ + K).
          </p>

          <div className="setup-path">
            {lastFolder ? (
              <>
                <span className="setup-path-label">Last used</span>
                <code>{lastFolder}</code>
              </>
            ) : (
              <code>No folder selected</code>
            )}
          </div>

          {lastFolder && (
            <p className="setup-warning">
              Choose your previous folder again to restore access, or select a new folder.
            </p>
          )}

          <button className="setup-button" onClick={() => void chooseFolder()}>
            Choose folder…
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="canvas-shell">
      <div className="canvas-editor">
        <Tldraw
          licenseKey={LICENSE_KEY || undefined}
          key={`${folder}::${activeWorkspace}`}
          hideUi={!showEditorUI}
          components={{ ContextMenu: null }}
          colorScheme="dark"
          initialTheme="default"
          themes={themes}
          assets={assets}
          onMount={handleMount}
        />
      </div>

      {textPrompt && (
        <div
          className="command-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) finishPrompt(null);
          }}
        >
          <section
            className="command-panel prompt-panel"
            role="dialog"
            aria-modal="true"
          >
            <div className="prompt-title">{textPrompt.title}</div>
            <input
              ref={promptInputRef}
              className="prompt-input"
              defaultValue={textPrompt.value}
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter")
                  finishPrompt(event.currentTarget.value);
                if (event.key === "Escape") finishPrompt(null);
              }}
            />
          </section>
        </div>
      )}

      {commandMode && (
        <div
          className="command-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCommandCenter();
          }}
        >
          <section
            className="command-panel"
            role="dialog"
            aria-modal="true"
            aria-label={
              commandMode === "export" ? "Export drawing" : "Command center"
            }
          >
            <div className="command-search">
              <span className="search-icon">⌕</span>
              <input
                ref={commandInputRef}
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                placeholder={
                  commandMode === "export"
                    ? "Search export formats..."
                    : "Search commands or workspaces..."
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    const first = filteredCommands[0];
                    if (first) void first.action();
                  }
                }}
              />
              <kbd>ESC</kbd>
            </div>

            <div className="command-results">
              {SECTIONS.map((section) => {
                const items = filteredCommands.filter(
                  (c) => c.section === section,
                );
                if (!items.length) return null;

                return (
                  <div className="command-section" key={section}>
                    <div className="section-label">{section}</div>
                    {items.map((command) => (
                      <button
                        className="command-item"
                        key={command.id}
                        onClick={() => void command.action()}
                      >
                        <span className="command-item-copy">
                          <span className="command-title">{command.title}</span>
                          <span className="command-description">
                            {command.description}
                          </span>
                        </span>
                        <span className="command-arrow">↵</span>
                      </button>
                    ))}
                  </div>
                );
              })}

              {filteredCommands.length === 0 && (
                <div className="empty-results">No matching commands</div>
              )}
            </div>

            <footer className="command-footer">
              <span>
                <kbd>↵</kbd> Select
              </span>
              <span>
                <kbd>ESC</kbd> Close
              </span>
              <span>{isFullscreen ? "Fullscreen" : "Windowed"}</span>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
