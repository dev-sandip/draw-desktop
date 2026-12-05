import { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "tldraw/tldraw.css";
import "./styles.css";
import { DrawingCanvas } from "./canvas/DrawingCanvas";
import { useDrawingFiles } from "./canvas/useDrawingFiles";
import { CommandPalette } from "./commands/CommandPalette";
import { createCommands } from "./commands/commands";
import { useCommandCenter } from "./commands/useCommandCenter";
import { TextPrompt } from "./commands/TextPrompt";
import { isAndroid } from "./platform";
import { WorkspaceSetup } from "./workspaces/WorkspaceSetup";
import { useWorkspaces } from "./workspaces/useWorkspaces";

export default function App() {
  const [showEditorUI, setShowEditorUI] = useState(isAndroid);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [textPrompt, setTextPrompt] = useState<{
    title: string;
    value: string;
    resolve: (result: string | null) => void;
  } | null>(null);

  const workspace = useWorkspaces(
    (title, value = "") =>
      new Promise<string | null>((resolve) => setTextPrompt({ title, value, resolve })),
    () => setShowEditorUI(isAndroid),
  );
  const { folder, activeWorkspace, editorRef, flushRef } = workspace;
  const drawingFiles = useDrawingFiles(folder, activeWorkspace, editorRef, flushRef);
  const { commandMode, toggleCommandCenter, closeCommandCenter } = useCommandCenter(
    workspace.ready && !!folder,
    !!textPrompt,
    drawingFiles.savingRef,
    drawingFiles.saveDrawing,
  );

  if (!workspace.ready) return <main className="canvas-shell" />;
  if (!folder) {
    return <WorkspaceSetup lastFolder={workspace.lastFolder} chooseFolder={workspace.chooseFolder} />;
  }

  const commands = createCommands({
    ...workspace,
    ...drawingFiles,
    folder,
    showEditorUI,
    saveDrawing: drawingFiles.saveDrawing,
    changeFolder: workspace.chooseFolder,
    toggleEditorUI: () => setShowEditorUI((value) => !value),
    async setFullscreen(value) {
      try {
        await getCurrentWindow().setFullscreen(value);
        setIsFullscreen(value);
      } catch (error) {
        console.error("Fullscreen failed:", error);
      }
    },
    zoomToFit: () => { editorRef.current?.zoomToFit(); },
  }).filter(({ section }) => !isAndroid || (section !== "Storage" && section !== "Display"));

  return (
    <main className="canvas-shell">
      <DrawingCanvas
        folder={folder}
        workspace={activeWorkspace}
        showEditorUI={showEditorUI}
        editorRef={editorRef}
        flushRef={flushRef}
      />
      {isAndroid && !commandMode && !textPrompt && (
        <button className="touch-command-button" onClick={toggleCommandCenter}>
          Commands
        </button>
      )}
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
