import { useRef, type RefObject } from "react";
import { getSnapshot, loadSnapshot, type Editor } from "tldraw";
import { readWorkspace, writeWorkspace } from "../storage";

export function useWorkspaceEditor(
  folder: string,
  workspace: string,
  editorRef: RefObject<Editor | null>,
  flushRef: RefObject<() => Promise<void>>,
) {
  const pendingWrite = useRef(Promise.resolve());

  function queueWrite(json: string) {
    // Prevent a slow autosave from overtaking a newer snapshot
    const write = pendingWrite.current.then(() => writeWorkspace(folder, workspace, json));
    pendingWrite.current = write.catch(() => {});
    return write;
  }

  function handleMount(editor: Editor) {
    editorRef.current = editor;

    let timer: number | undefined;
    let dirty = false;
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    const flush = async () => {
      window.clearTimeout(timer);
      if (!dirty) return pendingWrite.current;
      dirty = false;
      try {
        await queueWrite(JSON.stringify(getSnapshot(editor.store)));
      } catch (error) {
        console.error("Autosave failed:", error);
      }
    };

    flushRef.current = flush;

    (async () => {
      try {
        // Reopening a workspace can race with the outgoing editor's final autosave
        await pendingWrite.current;
        if (cancelled) return;
        const text = await readWorkspace(folder, workspace);
        if (cancelled) return;

        if (text) {
          loadSnapshot(editor.store, JSON.parse(text));
        } else {
          await queueWrite(JSON.stringify(getSnapshot(editor.store)));
        }
      } catch (error) {
        console.error("Could not load workspace:", error);
      }

      if (cancelled) return;

      // Restore the grid after loading because the snapshot can supply its own grid setting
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
      if (editorRef.current === editor) {
        editorRef.current = null;
        flushRef.current = async () => {};
      }
    };
  }

  return handleMount;
}
