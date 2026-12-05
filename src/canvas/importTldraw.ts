// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Conversion of legacy tldraw documents into Excalidraw scenes

import { readFile } from "@tauri-apps/plugin-fs";
import { convertToExcalidrawElements, FONT_FAMILY, getCommonBounds, getDataURL, normalizeLink } from "@excalidraw/excalidraw";
import type { BinaryFileData, BinaryFiles, DataURL } from "@excalidraw/excalidraw/types";
import type { ExcalidrawFreeDrawElement } from "@excalidraw/excalidraw/element/types";
import { b64Vecs, createTLSchema, type TLRecord, type TLShape } from "@tldraw/tlschema";
import { drawingFont, defaultDrawingFont } from "./fonts";
import { join } from "../storage";
import { createImageId, serializeScene } from "./scene";

type Skeleton = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];
type Point = { x: number; y: number };
type Placement = Point & { angle: number; groups: string[] };
type LegacyBinding = Extract<TLRecord, { typeName: "binding"; type: "arrow" }>;
type RichTextNode = { text?: string; type?: string; content?: RichTextNode[] };
const colors: Record<string, string> = {
  black: "#1e1e1e", grey: "#868e96", white: "#ffffff", violet: "#6741d9",
  "light-violet": "#b197fc", blue: "#1971c2", "light-blue": "#74c0fc", yellow: "#f08c00",
  orange: "#e8590c", green: "#2f9e44", "light-green": "#8ce99a", red: "#e03131",
  "light-red": "#ff8787",
};
const widths = { s: 1, m: 2, l: 4, xl: 6 };
const fontSizes = { s: 18, m: 24, l: 36, xl: 44 };
const cachedAsset = /^asset:draw-(cache|folder):([A-Za-z0-9_-]{21})$/;

function plainText(node: RichTextNode): string {
  if (node.type === "hardBreak") return "\n";
  return node.text ?? node.content?.map(plainText).join(node.type === "doc" ? "\n" : "") ?? "";
}

function rotate(point: Point, angle: number): Point {
  return {
    x: point.x * Math.cos(angle) - point.y * Math.sin(angle),
    y: point.x * Math.sin(angle) + point.y * Math.cos(angle),
  };
}

function place(parent: Placement, shape: TLShape): Placement {
  const { x, y } = rotate(shape, parent.angle);
  return { x: parent.x + x, y: parent.y + y, angle: parent.angle + shape.rotation, groups: parent.groups };
}

function centered(placement: Placement, width: number, height: number) {
  // Convert tldraw’s rotated top-left origin to Excalidraw’s center of rotation
  const half = { x: width / 2, y: height / 2 };
  const center = rotate(half, placement.angle);
  return { x: placement.x + center.x - half.x, y: placement.y + center.y - half.y };
}

function toPath(points: Point[], placement: Placement) {
  // Bake rotation into path points because Excalidraw paths use offsets from the first point
  const rotated = points.map((point) => rotate(point, placement.angle));
  const first = rotated[0];
  let minX = 0, minY = 0, maxX = 0, maxY = 0;
  const path = rotated.map(({ x, y }) => {
    const dx = x - first.x;
    const dy = y - first.y;
    minX = Math.min(minX, dx);
    minY = Math.min(minY, dy);
    maxX = Math.max(maxX, dx);
    maxY = Math.max(maxY, dy);
    return [dx, dy] as unknown as ExcalidrawFreeDrawElement["points"][number];
  });
  return { x: placement.x + first.x, y: placement.y + first.y, angle: 0 as ExcalidrawFreeDrawElement["angle"],
    width: maxX - minX, height: maxY - minY, points: path };
}

async function loadImage(asset: TLRecord | undefined, folder: string): Promise<BinaryFileData | null> {
  if (asset?.typeName !== "asset" || asset.type !== "image" || !asset.props.src) return null;
  const mimeType = asset.props.mimeType as BinaryFileData["mimeType"] | null;
  const src = asset.props.src;
  const type = mimeType ?? src.match(/^data:(image\/[a-z+.-]+)[;,]/i)?.[1] as BinaryFileData["mimeType"] | undefined;
  if (!type?.startsWith("image/")) return null;

  let dataURL: DataURL;
  const match = src.match(cachedAsset);
  if (match) {
    const [, location, key] = match;
    const path = location === "cache" ? await join(folder, "draw-assets", key) : await join(folder, `draw-asset-${key}`);
    const bytes = await readFile(path);
    dataURL = await getDataURL(new File([bytes], asset.props.name, { type }));
  } else if (/^data:image\//i.test(src)) {
    dataURL = src as DataURL;
  } else {
    return null;
  }

  return { id: createImageId(), dataURL, mimeType: type, created: Date.now() };
}

export async function importTldraw(data: unknown, folder: string) {
  const input = data as {
    document?: { store: Record<string, TLRecord>; schema: ReturnType<ReturnType<typeof createTLSchema>["serialize"]> };
    records?: TLRecord[];
    schema?: ReturnType<ReturnType<typeof createTLSchema>["serialize"]>;
    tldrawFileFormatVersion?: number;
  } | null;
  const snapshot = input?.document ?? (input?.tldrawFileFormatVersion === 1 && Array.isArray(input.records) && input.schema
    ? { store: Object.fromEntries(input.records.map((record) => [record.id, record])), schema: input.schema }
    : null);
  if (!snapshot?.store || !snapshot.schema) throw new Error("Expected a tldraw drawing");
  // Migrate legacy records before reading shape properties from the current schema
  const migrated = createTLSchema().migrateStoreSnapshot(snapshot);
  if (migrated.type !== "success") throw new Error(`Could not migrate tldraw records: ${migrated.reason}`);

  const store = migrated.value;
  const records = Object.values(store);
  const pages = records.filter((record) => record.typeName === "page").sort((a, b) => a.index < b.index ? -1 : 1);
  if (!pages.length) throw new Error("The tldraw drawing has no pages");
  const children = new Map<string, TLShape[]>();
  const files: BinaryFiles = {};
  const imageCache = new Map<string, Promise<BinaryFileData | null>>();
  const elements: ReturnType<typeof convertToExcalidrawElements> = [];
  const unsupported = new Set<string>();
  const placements = new Map<string, Placement>();
  const bindings = new Map<string, Partial<Record<"start" | "end", LegacyBinding>>>();

  for (const record of records) {
    if (record.typeName === "binding" && record.type === "arrow") {
      const terminals = bindings.get(record.fromId) ?? {};
      terminals[record.props.terminal] = record;
      bindings.set(record.fromId, terminals);
    }
    if (record.typeName !== "shape") continue;
    const siblings = children.get(record.parentId) ?? [];
    siblings.push(record);
    children.set(record.parentId, siblings);
  }
  for (const siblings of children.values()) siblings.sort((a, b) => a.index < b.index ? -1 : 1);

  function placeChildren(parentId: string, parent: Placement) {
    for (const shape of children.get(parentId) ?? []) {
      const placement = place(parent, shape);
      placements.set(shape.id, placement);
      const groups = shape.type === "group" ? [shape.id, ...parent.groups] : parent.groups;
      placeChildren(shape.id, { ...placement, groups });
    }
  }

  function arrowPoint(point: Point, binding: LegacyBinding | undefined, arrow: Placement): Point {
    if (!binding) return point;
    const target = store[binding.toId];
    const placement = placements.get(binding.toId);
    if (target?.typeName !== "shape" || !placement) return point;
    const { props } = target;
    const width = "w" in props ? props.w : target.type === "note" ? 200 * target.props.scale : 0;
    const height = "h" in props ? props.h : target.type === "note" ? 200 * target.props.scale : 0;
    const anchor = binding.props.isPrecise ? binding.props.normalizedAnchor : { x: 0.5, y: 0.5 };
    // Convert the target’s anchor from shape space through page space into arrow-local coordinates
    const offset = rotate({ x: width * anchor.x, y: height * anchor.y }, placement.angle);
    return rotate({ x: placement.x + offset.x - arrow.x, y: placement.y + offset.y - arrow.y }, -arrow.angle);
  }

  async function convertShape(shape: TLShape, placement: Placement): Promise<Skeleton | null> {
    const { props } = shape;
    const strokeColor = "color" in props ? colors[props.color] ?? colors.black : colors.black;
    const common = {
      id: shape.id, x: placement.x, y: placement.y,
      angle: placement.angle as ExcalidrawFreeDrawElement["angle"],
      groupIds: placement.groups, locked: shape.isLocked, opacity: shape.opacity * 100,
      strokeColor, strokeWidth: "size" in props ? widths[props.size] : 2,
      roughness: "dash" in props && props.dash === "draw" ? 1 : 0,
      strokeStyle: ("dash" in props && props.dash === "dashed" ? "dashed"
        : "dash" in props && props.dash === "dotted" ? "dotted" : "solid") as "dashed" | "dotted" | "solid",
      link: "url" in props && props.url ? normalizeLink(props.url) : null,
    };
    const text = "richText" in props ? plainText(props.richText as RichTextNode) : "";
    const label = {
      text, strokeColor,
      fontSize: "size" in props ? fontSizes[props.size] : 20,
      fontFamily: "font" in props
        ? drawingFont(props.font) ?? (props.font === "mono" ? FONT_FAMILY.Cascadia
          : props.font === "sans" ? FONT_FAMILY.Nunito : defaultDrawingFont)
        : defaultDrawingFont,
    };

    switch (shape.type) {
      case "geo": {
        const { w: width, h, growY, geo, fill } = shape.props;
        const height = h + growY;
        const type = geo === "ellipse" || geo === "oval" ? "ellipse" : geo === "diamond" ? "diamond" : "rectangle";
        if (!["rectangle", "ellipse", "diamond"].includes(geo)) unsupported.add(geo);
        return {
          ...common, ...centered(placement, width, height), type, width, height, label,
          backgroundColor: fill === "none" ? "transparent" : strokeColor,
          fillStyle: fill === "pattern" ? "hachure" : "solid",
        };
      }
      case "text": {
        const scale = shape.props.scale;
        return { ...common, ...label, type: "text", fontSize: label.fontSize * scale };
      }
      case "note": {
        const width = 200 * shape.props.scale;
        const height = (200 + shape.props.growY) * shape.props.scale;
        return { ...common, ...centered(placement, width, height),
          type: "rectangle", width, height, backgroundColor: strokeColor, label: { ...label, strokeColor: "#1e1e1e" } };
      }
      case "frame": {
        const { w: width, h: height, name } = shape.props;
        return { ...common, ...centered(placement, width, height),
          type: "rectangle", width, height, label: { text: name, verticalAlign: "top" } };
      }
      case "image": {
        const { assetId, w: width, h: height, flipX, flipY, crop } = shape.props;
        if (!assetId) break;
        if (!imageCache.has(assetId)) {
          imageCache.set(assetId, loadImage(store[assetId], folder).catch((error) => {
            console.error("Could not read tldraw image:", error);
            return null;
          }));
        }
        const file = await imageCache.get(assetId);
        if (!file) break;
        files[file.id] = file;
        if (crop) unsupported.add("image crop");
        return { ...common, ...centered(placement, width, height), type: "image",
          width, height, fileId: file.id, status: "saved", scale: [flipX ? -1 : 1, flipY ? -1 : 1] };
      }
      case "line": {
        const points = Object.values(shape.props.points).sort((a, b) => a.index < b.index ? -1 : 1);
        if (points.length < 2) break;
        return { ...common, ...toPath(points, placement), type: "line" };
      }
      case "arrow": {
        const { bend, arrowheadStart, arrowheadEnd } = shape.props;
        const terminals = bindings.get(shape.id);
        const start = arrowPoint(shape.props.start, terminals?.start, placement);
        const end = arrowPoint(shape.props.end, terminals?.end, placement);
        const points = [start];
        const length = Math.hypot(end.x - start.x, end.y - start.y);
        // Approximate the tldraw curve with a midpoint offset perpendicular to the arrow
        if (bend && length) {
          points.push({ x: (start.x + end.x) / 2 + (end.y - start.y) / length * bend,
            y: (start.y + end.y) / 2 - (end.x - start.x) / length * bend });
        }
        points.push(end);
        return { ...common, ...toPath(points, placement), type: "arrow", label,
          startArrowhead: arrowheadStart === "none" ? null : "arrow",
          endArrowhead: arrowheadEnd === "none" ? null : "arrow" };
      }
      case "draw":
      case "highlight": {
        const points = shape.props.segments.flatMap(({ path, dim }) =>
          b64Vecs.decodePoints(path, dim ?? 3).map((point) => ({
            x: point.x * shape.props.scale * shape.props.scaleX,
            y: point.y * shape.props.scale * shape.props.scaleY, z: point.z ?? 0.5,
          })));
        if (!points.length) break;
        const base = convertToExcalidrawElements([{ ...common, type: "rectangle" }], { regenerateIds: false })[0];
        return { ...base, ...toPath(points, placement), type: "freedraw",
          simulatePressure: shape.type === "highlight" || !shape.props.isPen,
          pressures: points.map((point) => point.z),
          strokeOptions: { variability: "variable", streamline: 0.5 },
          ...(shape.type === "highlight" && { opacity: common.opacity * 0.4, strokeWidth: common.strokeWidth * 5 }),
        };
      }
    }

    unsupported.add(shape.type);
    return null;
  }

  async function visit(parentId: string, skeletons: Skeleton[]) {
    for (const shape of children.get(parentId) ?? []) {
      const placement = placements.get(shape.id);
      if (!placement) continue;
      if (shape.type !== "group") {
        const element = await convertShape(shape, placement);
        if (element) skeletons.push(element);
      }
      await visit(shape.id, skeletons);
    }
  }

  let offset = 0;
  for (const page of pages) {
    const skeletons: Skeleton[] = [];
    // Resolve placements before converting arrows so their targets can appear later in the page
    placeChildren(page.id, { x: 0, y: 0, angle: 0, groups: [] });
    await visit(page.id, skeletons);
    const converted = convertToExcalidrawElements(skeletons, { regenerateIds: false });
    if (!converted.length) continue;
    if (pages.length === 1) {
      elements.push(...converted);
    } else {
      // Lay out pages side by side to avoid overlapping shapes from separate page origins
      const [left, top, right] = getCommonBounds(converted);
      elements.push(...converted.map((element) => ({
        ...element, x: element.x - left + offset, y: element.y - top,
      })));
      offset += right - left + 160;
    }
  }

  if (records.some((record) => record.typeName === "binding")) unsupported.add("shape bindings");
  return { json: serializeScene(elements, {}, files), unsupported: [...unsupported], pageCount: pages.length };
}
