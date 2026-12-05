// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Drawing save, image export, and image insertion through native dialogs

import { useRef, type RefObject } from "react";
import {
  CaptureUpdateAction, convertToExcalidrawElements, exportScene, getDataURL,
  viewportCoordsToSceneCoords,
} from "@excalidraw/excalidraw";
import type { BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { createImageId, EXPORT_BACKGROUND, serializeEditor } from "./scene";
import { basename } from "@tauri-apps/api/path";
import { message, open, save } from "@tauri-apps/plugin-dialog";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";
import { join, WORKSPACE_EXTENSION } from "../storage";

const IMAGE_TYPES: Partial<Record<string, BinaryFileData["mimeType"]>> = {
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
  editorRef: RefObject<ExcalidrawImperativeAPI | null>,
  flushRef: RefObject<() => Promise<void>>,
) {
  const savingRef = useRef(false);

  async function saveDrawing() {
    const editor = editorRef.current;
    if (!folder || !editor || savingRef.current) return;

    savingRef.current = true;
    try {
      const workspacePath = await join(folder, `${activeWorkspace}${WORKSPACE_EXTENSION}`);
      const target = await save({
        title: "Save drawing",
        defaultPath: workspacePath,
        filters: [{ name: "Excalidraw drawing", extensions: ["excalidraw"] }],
      });
      if (!target || editorRef.current !== editor) return;

      // Prevent an in-flight autosave from overwriting a manual save to the workspace path
      await flushRef.current().catch(() => {});
      if (editorRef.current !== editor) return;
      const json = serializeEditor(editor, target === workspacePath);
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
      const json = serializeEditor(editor);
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

  async function exportImage(format: "png" | "svg") {
    const editor = editorRef.current;
    if (!editor) return;

    const elements = editor.getSceneElements();
    if (!elements.length) {
      await message("There is nothing to export.");
      return;
    }

    try {
      const data = { elements, files: editor.getFiles() };
      const { theme, viewBackgroundColor } = editor.getAppState();
      const config = {
        theme,
        canvasBackgroundColor: viewBackgroundColor === "transparent" ? EXPORT_BACKGROUND : viewBackgroundColor,
      };

      if (format === "png") {
        const blob = await exportScene({ type: "png", data, config: { ...config, scale: 2 } });
        await saveBytes(`${activeWorkspace}.png`, new Uint8Array(await blob.arrayBuffer()), "png", "PNG image");
      } else {
        const svg = await exportScene({ type: "svg", data, config });
        await saveBytes(`${activeWorkspace}.svg`, new TextEncoder().encode(svg.outerHTML), "svg", "SVG image");
      }
    } catch (error) {
      console.error(error);
      await message(`Could not export ${format.toUpperCase()}.`, { kind: "error" });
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
      if (!type) throw new Error("Unsupported image format");
      const bytes = await readFile(path);
      const dataURL = await getDataURL(new File([bytes], name, { type }));
      const image = new Image();
      image.src = dataURL;
      await image.decode();
      if (editorRef.current !== editor) return;

      const state = editor.getAppState();
      const center = viewportCoordsToSceneCoords({
        clientX: state.offsetLeft + state.width / 2,
        clientY: state.offsetTop + state.height / 2,
      }, state);
      // Fit the image within the visible viewport at the current zoom without upscaling it
      const scale = Math.min(1, state.width * 0.8 / (image.naturalWidth * state.zoom.value),
        state.height * 0.8 / (image.naturalHeight * state.zoom.value));
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      const id = createImageId();
      const [element] = convertToExcalidrawElements([{
        type: "image", fileId: id, status: "saved",
        x: center.x - width / 2, y: center.y - height / 2, width, height,
      }]);
      editor.addFiles([{ id, dataURL, mimeType: type, created: Date.now() }]);
      editor.updateScene({
        elements: [...editor.getSceneElementsIncludingDeleted(), element],
        appState: { selectedElementIds: { [element.id]: true } },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      document.querySelector<HTMLElement>(".canvas-editor .excalidraw")?.focus();
    } catch (error) {
      console.error(error);
      await message("Could not insert the image.", { kind: "error" });
    }
  }

  return {
    saveDrawing, exportJSON, insertImage, savingRef,
    exportPNG: () => exportImage("png"),
    exportSVG: () => exportImage("svg"),
  };
}
