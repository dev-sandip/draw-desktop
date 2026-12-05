// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Tauri settings storage and workspace file operations

import {
  exists,
  readDir,
  readTextFile,
  remove,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { load } from "@tauri-apps/plugin-store";
import { open } from "@tauri-apps/plugin-dialog";
import { join } from "@tauri-apps/api/path";

export const WORKSPACE_EXTENSION = ".excalidraw";

// Share the store load promise so concurrent startup reads use the same handle
let storePromise: ReturnType<typeof load> | null = null;
const getStore = () =>
  (storePromise ??= load("settings.json", { defaults: {}, autoSave: false }));

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await (await getStore()).get<T>(key)) ?? undefined;
}

export async function setSetting(key: string, value: unknown) {
  const store = await getStore();
  await store.set(key, value);
  await store.save();
}

export async function pickFolder(): Promise<string | null> {
  const result = await open({
    directory: true,
    recursive: true,
    multiple: false,
    title: "Choose where to save your canvases",
  });
  return typeof result === "string" ? result : null;
}

export function sanitizeName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "-").trim();
}

async function pathFor(folder: string, name: string) {
  return join(folder, `${name}${WORKSPACE_EXTENSION}`);
}

export async function listWorkspaces(folder: string): Promise<string[]> {
  const entries = await readDir(folder);
  return entries
    .filter((e) => e.isFile && e.name.endsWith(WORKSPACE_EXTENSION))
    .map((e) => e.name.slice(0, -WORKSPACE_EXTENSION.length))
    .sort((a, b) => a.localeCompare(b));
}

export async function readWorkspace(folder: string, name: string) {
  const path = await pathFor(folder, name);
  return (await exists(path)) ? readTextFile(path) : null;
}

export async function writeWorkspace(
  folder: string,
  name: string,
  json: string,
  createNew = false,
) {
  await writeTextFile(await pathFor(folder, name), json, { createNew });
}

export async function renameWorkspaceFile(
  folder: string,
  from: string,
  to: string,
) {
  await rename(await pathFor(folder, from), await pathFor(folder, to));
}

export async function deleteWorkspaceFile(folder: string, name: string) {
  const path = await pathFor(folder, name);
  if (await exists(path)) await remove(path);
}

export async function folderIsUsable(folder: string) {
  try {
    await readDir(folder);
    return true;
  } catch {
    return false;
  }
}

export { join };
