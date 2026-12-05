// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Bundled drawing fonts and their Excalidraw provider

import { FONT_FAMILY, registerFontResolvers, type CustomFontFamily, type FontProviders } from "@excalidraw/excalidraw";
import architects from "../assets/drawing-fonts/architects-daughter.woff2?url";
import recursive from "../assets/drawing-fonts/recursive.woff2?url";
import plex from "../assets/drawing-fonts/ibm-plex-mono.woff2?url";
import patrick from "../assets/drawing-fonts/patrick-hand.woff2?url";

const provider = "dev.thesandip.draw";
const faces = {
  "architects-daughter": { label: "Architects Daughter", uri: architects, unitsPerEm: 1024, ascender: 1010, descender: -413, lineHeight: 1.4 },
  recursive: { label: "Recursive Mono Casual", uri: recursive, unitsPerEm: 1000, ascender: 950, descender: -250, lineHeight: 1.2 },
  "ibm-plex-mono": { label: "IBM Plex Mono", uri: plex, unitsPerEm: 1000, ascender: 1025, descender: -275, lineHeight: 1.3 },
  "patrick-hand": { label: "Patrick Hand", uri: patrick, unitsPerEm: 1000, ascender: 1042, descender: -312, lineHeight: 1.35 },
};

export function drawingFont(id: string): CustomFontFamily | undefined {
  return Object.prototype.hasOwnProperty.call(faces, id) ? `${provider}:${id}` as CustomFontFamily : undefined;
}

export const defaultDrawingFont = drawingFont("architects-daughter")!;

export const drawingFontTopPicks = [
  defaultDrawingFont, drawingFont("recursive")!, drawingFont("patrick-hand")!,
  FONT_FAMILY.Excalifont, FONT_FAMILY.Nunito, FONT_FAMILY["Comic Shanns"],
];

const resolve: FontProviders[string]["resolve"] = async (id) => {
  if (!drawingFont(id)) throw new Error(`Unknown Draw font: ${id}`);
  const { uri, label, ...metrics } = faces[id as keyof typeof faces];
  return {
    label,
    fontFaces: [{ uri: new URL(uri, window.location.href).href }],
    metadata: { metrics },
  };
};

export const fontProviders: FontProviders = {
  [provider]: {
    resolve,
    availableFonts: Object.entries(faces).map(([id, { label }]) => ({ id, label })),
    getKind: (id) => id === "recursive" || id === "ibm-plex-mono" ? "code" : "hand-drawn",
  },
};

// Register the same provider for scene operations that run outside the mounted editor
registerFontResolvers({ [provider]: resolve });
