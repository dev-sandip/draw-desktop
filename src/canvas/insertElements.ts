// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Scene insertion and focus helpers for the current canvas

import { CaptureUpdateAction, getCommonBounds, newElementWith, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

export function insertAtCenter(editor: ExcalidrawImperativeAPI, elements: readonly ExcalidrawElement[], inset = 0) {
  if (!elements.length || editor.isDestroyed) return;
  const state = editor.getAppState();
  const center = viewportCoordsToSceneCoords({
    clientX: state.offsetLeft + (state.width - inset) / 2,
    clientY: state.offsetTop + state.height / 2,
  }, state);
  const [left, top, right, bottom] = getCommonBounds(elements);
  const dx = center.x - (left + right) / 2;
  const dy = center.y - (top + bottom) / 2;
  // Clear incoming indices so Excalidraw can order the inserted batch in the destination scene
  const positioned = elements.map((element) => newElementWith(element, {
    x: element.x + dx, y: element.y + dy, index: null,
  }));
  editor.setActiveTool({ type: "selection" });
  editor.updateScene({
    elements: [...editor.getSceneElementsIncludingDeleted(), ...positioned],
    appState: { selectedElementIds: Object.fromEntries(positioned.map(({ id }) => [id, true])) },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  focusDrawing();
}

export function focusDrawing() {
  document.querySelector<HTMLElement>(".canvas-editor .excalidraw")?.focus();
}
