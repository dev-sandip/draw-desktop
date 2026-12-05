// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Excalidraw workspace host with Draw toolbar and diagram sidebar

import { useCallback, useRef, useState, type RefObject } from "react";
import { Command, LayoutGrid, PanelTop, X } from "lucide-react";
import { Excalidraw } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, ExcalidrawProps } from "@excalidraw/excalidraw/types";
import { IconPicker } from "./IconPicker";
import { fontProviders } from "./fonts";
import { focusDrawing } from "./insertElements";
import type { useDrawingLibrary } from "./useDrawingLibrary";
import { useWorkspaceEditor } from "./useWorkspaceEditor";

type DrawingCanvasProps = {
  folder: string;
  workspace: string;
  showEditorUI: boolean;
  editorRef: RefObject<ExcalidrawImperativeAPI | null>;
  flushRef: RefObject<() => Promise<void>>;
  library: ReturnType<typeof useDrawingLibrary>;
  openCommands: () => void;
  toggleTools: () => void;
};

export function DrawingCanvas({
  folder, workspace, showEditorUI, editorRef, flushRef, library, openCommands, toggleTools,
}: DrawingCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<ExcalidrawImperativeAPI | null>(null);
  const [iconsOpen, setIconsOpen] = useState(false);
  const [lightTheme, setLightTheme] = useState(false);
  const { scene, loadFailed, saveFailed, onChange } = useWorkspaceEditor(folder, workspace, editorRef, flushRef);
  const initialize = useCallback((api: ExcalidrawImperativeAPI) => {
    editorRef.current = api;
    setEditor(api);
  }, [editorRef]);
  const getInitialData = useCallback(() => scene ? { ...scene, libraryItems: library.getItems() } : null,
    [scene, library.getItems]);

  const handleChange: NonNullable<ExcalidrawProps["onChange"]> = (elements, state, files) => {
    const canvas = container.current;
    const style = canvas?.style;
    const zoom = state.zoom.value;
    // Match the CSS grid offset to Excalidraw panning in screen pixels
    style?.setProperty("--draw-grid-x", `${state.scrollX * zoom}px`);
    style?.setProperty("--draw-grid-y", `${state.scrollY * zoom}px`);
    const isLight = state.theme === "light";
    setLightTheme(isLight);
    canvas?.classList.toggle("draw-canvas-light", isLight);
    canvas?.classList.toggle("draw-native-grid", state.gridModeEnabled);
    if (state.openSidebar) setIconsOpen(false);
    onChange(elements, state, files);
  };

  function toggleIcons() {
    editor?.toggleSidebar({ name: null, force: false });
    setIconsOpen((value) => !value);
  }

  return (
    <div className={showEditorUI ? "draw-shell" : "draw-shell draw-shell--quiet"}>
      {showEditorUI && (
        <header className={lightTheme ? "draw-header draw-header--light" : "draw-header"}>
          <button type="button" className="draw-brand" onClick={openCommands} title="Open command palette">
            <img alt="" src={`${import.meta.env.BASE_URL}draw.svg`} /><span>Draw</span>
          </button>
          <span className="draw-header-divider" />
          <span className="draw-workspace" title={workspace}>{workspace}</span>
          <div className="draw-header-actions">
            {editor && (
              <button type="button" aria-label="Diagram icons" title="Diagram icons" aria-pressed={iconsOpen} onClick={toggleIcons}>
                <LayoutGrid size={16} /><span>Diagram icons</span>
              </button>
            )}
            <button type="button" aria-label="Hide editor tools" title="Hide editor tools" onClick={() => {
              setIconsOpen(false);
              toggleTools();
              focusDrawing();
            }}>
              <PanelTop size={16} />
            </button>
            <button type="button" aria-label="Open command palette" title="Open command palette" onClick={openCommands}><Command size={16} /></button>
          </div>
        </header>
      )}
      <div ref={container} className="canvas-editor draw-engine">
        {scene && library.ready && (
          <Excalidraw
            onInitialize={initialize}
            initialData={getInitialData}
            name={workspace}
            ui={showEditorUI}
            fontProviders={fontProviders}
            onChange={handleChange}
            onLibraryChange={library.onLibraryChange}
            autoFocus
          />
        )}
        {loadFailed && <p className="canvas-status" role="alert">Could not open this workspace. Use Ctrl/⌘+K to switch workspaces.</p>}
        {saveFailed && <p className="canvas-status" role="alert">Autosave failed. Use Ctrl/⌘+S to save a copy.</p>}
      </div>
      {showEditorUI && editor && iconsOpen && (
        <aside className="draw-sidebar" aria-label="Diagram icons">
          <header>
            <h2>Diagram icons</h2>
            <button type="button" aria-label="Close icon picker" title="Close icon picker" onClick={() => { setIconsOpen(false); focusDrawing(); }}><X size={17} /></button>
          </header>
          <IconPicker editor={editor} />
        </aside>
      )}
    </div>
  );
}
