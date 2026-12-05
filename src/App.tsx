// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Root application shell for workspace selection, drawing, and commands

import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "@excalidraw/excalidraw/index.css";
import "./styles.css";
import { DrawingCanvas } from "./canvas/DrawingCanvas";
import { useDrawingLibrary } from "./canvas/useDrawingLibrary";
import { focusDrawing } from "./canvas/insertElements";
import { useDrawingFiles } from "./canvas/useDrawingFiles";
import { CommandPalette } from "./commands/CommandPalette";
import { createCommands } from "./commands/commands";
import { useCommandCenter } from "./commands/useCommandCenter";
import { TextPrompt } from "./commands/TextPrompt";
import { WorkspaceSetup } from "./workspaces/WorkspaceSetup";
import { useWorkspaces } from "./workspaces/useWorkspaces";

export default function App() {
  const [showEditorUI, setShowEditorUI] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [textPrompt, setTextPrompt] = useState<{
    title: string;
    value: string;
    resolve: (result: string | null) => void;
  } | null>(null);

  const workspace = useWorkspaces(
    (title, value = "") =>
      new Promise<string | null>((resolve) => setTextPrompt({ title, value, resolve })),
  );
  const toggleTools = () => setShowEditorUI((value) => !value);
  const { folder, activeWorkspace, editorRef, flushRef } = workspace;
  const library = useDrawingLibrary(editorRef);
  const drawingFiles = useDrawingFiles(folder, activeWorkspace, editorRef, flushRef);
  const { commandMode, openCommandCenter, closeCommandCenter } = useCommandCenter(
    workspace.ready && !!folder,
    !!textPrompt,
    drawingFiles.savingRef,
    drawingFiles.saveDrawing,
  );

  // Restore canvas focus after an overlay closes if no other control took focus
  useEffect(() => {
    if (!commandMode && !textPrompt && document.activeElement === document.body) {
      focusDrawing();
    }
  }, [commandMode, textPrompt]);

  if (!workspace.ready) return <main className="canvas-shell" />;
  if (!folder) {
    return <WorkspaceSetup lastFolder={workspace.lastFolder} chooseFolder={workspace.chooseFolder} />;
  }

  function zoomToFit() {
    const editor = editorRef.current;
    if (editor?.getSceneElements().length) {
      void editor.setViewport({
        target: editor.getSceneElements(), fit: "contain",
        offsets: { top: 44, left: 24, right: 24, bottom: 76 },
      });
      focusDrawing();
    }
  }

  const commands = createCommands({
    ...workspace,
    ...drawingFiles,
    ...library,
    folder,
    showEditorUI,
    saveDrawing: drawingFiles.saveDrawing,
    changeFolder: workspace.chooseFolder,
    toggleEditorUI: toggleTools,
    async setFullscreen(value) {
      try {
        await getCurrentWindow().setFullscreen(value);
        setIsFullscreen(value);
      } catch (error) {
        console.error("Fullscreen failed:", error);
      }
    },
    zoomToFit,
  });

  return (
    <main className="canvas-shell">
      {/* Remount Excalidraw so each workspace loads its own scene and undo history */}
      <DrawingCanvas
        key={JSON.stringify([folder, activeWorkspace])}
        folder={folder}
        workspace={activeWorkspace}
        showEditorUI={showEditorUI}
        editorRef={editorRef}
        flushRef={flushRef}
        library={library}
        openCommands={openCommandCenter}
        toggleTools={toggleTools}
      />
      {textPrompt && (
        <TextPrompt
          textPrompt={textPrompt}
          finishPrompt={(result) => {
            textPrompt.resolve(result);
            setTextPrompt(null);
          }}
        />
      )}
      {commandMode && (
        <CommandPalette
          key={commandMode}
          commandMode={commandMode}
          commands={commands}
          isFullscreen={isFullscreen}
          closeCommandCenter={closeCommandCenter}
        />
      )}
    </main>
  );
}
