import { useMemo, type RefObject } from "react";
import { Tldraw, type Editor } from "tldraw";
import { workspaceAssets } from "../storage";
import { fontTranslations } from "./fonts";
import { themes } from "./theme";
import { useWorkspaceEditor } from "./useWorkspaceEditor";

const LICENSE_KEY = import.meta.env.VITE_TLDRAW_LICENSE_KEY;
const components = { ContextMenu: null };
const overrides = { translations: fontTranslations };

type DrawingCanvasProps = {
  folder: string;
  workspace: string;
  showEditorUI: boolean;
  editorRef: RefObject<Editor | null>;
  flushRef: RefObject<() => Promise<void>>;
};

export function DrawingCanvas({ folder, workspace, showEditorUI, editorRef, flushRef }: DrawingCanvasProps) {
  const assets = useMemo(() => workspaceAssets(folder), [folder]);
  const onMount = useWorkspaceEditor(folder, workspace, editorRef, flushRef);

  return (
    <div className="canvas-editor">
      <Tldraw
        key={JSON.stringify([folder, workspace])}
        licenseKey={LICENSE_KEY || undefined}
        hideUi={!showEditorUI}
        components={components}
        overrides={overrides}
        colorScheme="dark"
        initialTheme="default"
        themes={themes}
        assets={assets}
        onMount={onMount}
      />
    </div>
  );
}
