// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Excalidraw scene serialization and Draw workspace restoration

import { loadFromBlob, serializeAsJSON } from "@excalidraw/excalidraw";
import type { AppState, BinaryFiles, ExcalidrawInitialDataState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, FileId } from "@excalidraw/excalidraw/element/types";

import { defaultDrawingFont, drawingFontTopPicks } from "./fonts";

export const EXPORT_BACKGROUND = "#fafafa";
export const DEFAULT_STROKE_COLOR = "#000000";

export function createImageId(): FileId {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("") as FileId;
}

export function serializeScene(
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: BinaryFiles,
) {
  const viewBackgroundColor = appState.viewBackgroundColor === "transparent" ? EXPORT_BACKGROUND : appState.viewBackgroundColor;
  return serializeAsJSON(elements, { ...appState, viewBackgroundColor: viewBackgroundColor ?? EXPORT_BACKGROUND }, files, "local");
}

export function serializeWorkspace(
  elements: readonly ExcalidrawElement[],
  state: AppState,
  files: BinaryFiles,
) {
  const { scrollX, scrollY, zoom } = state;
  return JSON.stringify({
    ...JSON.parse(serializeScene(elements, state, files)),
    // Store camera and appearance separately to restore the Draw workspace view
    drawCamera: { scrollX, scrollY, zoom: zoom.value },
    drawAppearance: {
      theme: state.theme,
      background: state.viewBackgroundColor,
      font: state.currentItemFontFamily,
      fontTopPicks: state.fontTopPicks,
    },
  });
}

export function serializeEditor(editor: ExcalidrawImperativeAPI, includeCamera = false) {
  const serialize = includeCamera ? serializeWorkspace : serializeScene;
  return serialize(editor.getSceneElements(), editor.getAppState(), editor.getFiles());
}

export async function readScene(json: string): Promise<ExcalidrawInitialDataState> {
  const data = JSON.parse(json);
  if (data?.type !== "excalidraw" || !Array.isArray(data.elements)) {
    throw new Error("Expected an Excalidraw scene");
  }
  const restored = await loadFromBlob(new Blob([json], { type: "application/json" }), null, null);
  const camera = data.drawCamera;
  const appearance = data.drawAppearance;
  const zoom = camera?.zoom;
  const hasCamera = Number.isFinite(camera?.scrollX) && Number.isFinite(camera?.scrollY)
    && Number.isFinite(zoom) && zoom >= 0.1 && zoom <= 30;

  return {
    ...restored,
    // Fit drawings with missing or invalid camera data so their content is visible on open
    scrollToContent: !hasCamera,
    appState: {
      ...restored.appState,
      ...(hasCamera && { scrollX: camera.scrollX, scrollY: camera.scrollY, zoom: { value: zoom } }),
      theme: appearance?.theme === "light" ? "light" : "dark",
      viewBackgroundColor: (typeof appearance?.background === "string" ? appearance.background : null)
        ?? (restored.appState.viewBackgroundColor === EXPORT_BACKGROUND ? "transparent" : restored.appState.viewBackgroundColor),
      currentItemStrokeColor: DEFAULT_STROKE_COLOR,
      currentItemFontFamily: appearance?.font ?? defaultDrawingFont,
      fontTopPicks: appearance?.fontTopPicks ?? drawingFontTopPicks,
    },
  };
}
