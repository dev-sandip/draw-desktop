// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Diagram icon catalogs and SVG insertion into Excalidraw

import {
  Box, Boxes, Braces, Cloud, CodeXml, Container, Cpu, Database, FileCode, Folder,
  Globe, HardDrive, Layers, ListOrdered, LockKeyhole, Mail, Monitor, Network,
  RadioTower, Server, ShieldCheck, Smartphone, Unplug, User, Users, Workflow, Zap,
} from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { convertToExcalidrawElements, getDataURL } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import brands from "./diagramLogos.json";
import { createImageId } from "./scene";
import { insertAtCenter } from "./insertElements";

const symbols = [
  ["Server", Server], ["Database", Database], ["Cloud", Cloud], ["Network", Network],
  ["Load balancer", Workflow], ["Message queue", ListOrdered], ["Storage", HardDrive],
  ["Container", Container], ["Deployment", Boxes], ["Compute", Cpu], ["Function", Zap],
  ["API", Braces], ["Gateway", Unplug], ["Internet", Globe], ["Broadcast", RadioTower],
  ["Desktop client", Monitor], ["Mobile client", Smartphone], ["User", User], ["Team", Users],
  ["Identity", LockKeyhole], ["Firewall", ShieldCheck], ["Email", Mail], ["Repository", Folder],
  ["Code", CodeXml], ["Configuration", FileCode], ["Package", Box], ["Layers", Layers],
] as const;

export const iconCategories = ["Architecture", "Technology", "Devicon", "Lucide"] as const;
export type IconCategory = typeof iconCategories[number];
export type DiagramIcon = { name: string; category: IconCategory; svg: string };

type IconData = {
  body: string;
  width?: number;
  height?: number;
  left?: number;
  top?: number;
};

function iconSvg(icon: IconData, defaults: Omit<IconData, "body"> = {}) {
  const { width = defaults.width ?? 16, height = defaults.height ?? 16, left = 0, top = 0 } = icon;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}" color="#a78bfa">${icon.body}</svg>`;
}

export function iconImage(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const architectureIcons: DiagramIcon[] = symbols.map(([name, Icon]) => ({
  name,
  category: "Architecture",
  svg: renderToStaticMarkup(<Icon color="#a78bfa" size={48} strokeWidth={1.65} />),
}));

let technologyIcons: Promise<DiagramIcon[]> | undefined;

export function loadTechnologyIcons() {
  technologyIcons ??= fetch(`${import.meta.env.BASE_URL}diagram-logos.json`).then(async (response) => {
    if (!response.ok) throw new Error("Could not load the technology icons");
    const data: Record<string, IconData> = await response.json();
    return Object.entries(brands).map(([id, name]): DiagramIcon => ({
      name,
      category: "Technology",
      svg: iconSvg(data[id]),
    }));
  }).catch((error) => {
    technologyIcons = undefined;
    throw error;
  });
  return technologyIcons;
}

const remoteCatalogs = {
  Devicon: "https://cdn.jsdelivr.net/npm/@iconify-json/devicon@1.2.88/icons.json",
  Lucide: "https://cdn.jsdelivr.net/npm/@iconify-json/lucide@1.2.164/icons.json",
} as const;
type OnlineCategory = keyof typeof remoteCatalogs;
const onlineIcons = new Map<OnlineCategory, Promise<DiagramIcon[]>>();

export function loadOnlineIcons(category: OnlineCategory): Promise<DiagramIcon[]> {
  // Reuse catalog requests across picker mounts and clear failures so a later mount can retry
  const existing = onlineIcons.get(category);
  if (existing) return existing;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8_000);
  const request = fetch(remoteCatalogs[category], { signal: controller.signal }).then(async (response) => {
    if (!response.ok) throw new Error(`Could not load the ${category} icons`);
    const data: Omit<IconData, "body"> & { icons: Record<string, IconData> } = await response.json();
    return Object.entries(data.icons).map(([name, icon]): DiagramIcon => ({
      name,
      category,
      svg: iconSvg(icon, data),
    }));
  }).catch((error) => {
    onlineIcons.delete(category);
    throw error;
  }).finally(() => window.clearTimeout(timeout));
  onlineIcons.set(category, request);
  return request;
}

export async function insertDiagramIcon(editor: ExcalidrawImperativeAPI, icon: DiagramIcon) {
  const dataURL = await getDataURL(new Blob([icon.svg], { type: "image/svg+xml" }));
  const image = new Image();
  image.src = dataURL;
  await image.decode();
  if (editor.isDestroyed) return;
  const scale = 80 / Math.max(image.naturalWidth, image.naturalHeight);
  const id = createImageId();
  const elements = convertToExcalidrawElements([{
    type: "image", fileId: id, status: "saved", x: 0, y: 0,
    width: image.naturalWidth * scale, height: image.naturalHeight * scale,
    customData: { diagramIcon: icon.name },
  }]);
  editor.addFiles([{ id, dataURL, mimeType: "image/svg+xml", created: Date.now() }]);
  insertAtCenter(editor, elements, editor.getAppState().width > 740 ? 300 : 0);
}
