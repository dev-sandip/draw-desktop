import { useRef, type RefObject } from "react";
import { getSnapshot, type Editor } from "tldraw";
import { basename } from "@tauri-apps/api/path";
import { message, open, save } from "@tauri-apps/plugin-dialog";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";
import { join, portableSnapshot } from "../storage";

const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
};

export function useDrawingFiles(
  folder: string | null,
  activeWorkspace: string,
  editorRef: RefObject<Editor | null>,
  flushRef: RefObject<() => Promise<void>>,
) {
  const savingRef = useRef(false);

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

  async function insertImage() {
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

  return { saveDrawing, exportJSON, exportPNG, exportSVG, insertImage, savingRef };
}
