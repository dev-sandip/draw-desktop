import {
  exists,
  mkdir,
  readDir,
  readFile,
  readTextFile,
  remove,
  rename,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { load } from "@tauri-apps/plugin-store";
import { open } from "@tauri-apps/plugin-dialog";
import { appDataDir, join } from "@tauri-apps/api/path";
import { isAndroid } from "./platform";
import {
  FileHelpers,
  uniqueId,
  type TLAsset,
  type TLAssetStore,
  type TLEditorSnapshot,
} from "tldraw";

const EXT = ".tldraw.json";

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
  if (isAndroid) {
    const folder = await join(await appDataDir(), "workspaces");
    await mkdir(folder, { recursive: true });
    return folder;
  }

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
  return join(folder, `${name}${EXT}`);
}

export async function listWorkspaces(folder: string): Promise<string[]> {
  const entries = await readDir(folder);
  return entries
    .filter((e) => e.isFile && e.name.endsWith(EXT))
    .map((e) => e.name.slice(0, -EXT.length))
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

const ASSET_SOURCE = /^asset:draw-(cache|folder):([A-Za-z0-9_-]{21})$/;
const ASSET_DIRECTORY = "draw-assets";

async function resolveWorkspaceAsset(folder: string, asset: TLAsset) {
  const src = asset.props.src;
  const cached = src?.match(ASSET_SOURCE);
  if (!cached || asset.type === "bookmark") return src;

  const [, location, id] = cached;
  const path = location === "cache"
    ? await join(folder, ASSET_DIRECTORY, id)
    : await join(folder, `draw-asset-${id}`);
  const bytes = await readFile(path);
  return FileHelpers.blobToDataUrl(new Blob([bytes], {
    type: asset.props.mimeType ?? undefined,
  }));
}

export function workspaceAssets(folder: string): TLAssetStore {
  return {
    async upload(_asset, file, signal) {
      const id = uniqueId();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const directory = await join(folder, ASSET_DIRECTORY);
      signal?.throwIfAborted();
      try {
        await mkdir(directory, { recursive: true });
        await writeFile(await join(directory, id), bytes, { createNew: true });
        return { src: `asset:draw-cache:${id}` };
      } catch (error) {
        // Avoid losing uploads when older folder grants only allow direct children
        if (!/forbidden path/i.test(String(error))) throw error;
        signal?.throwIfAborted();
        await writeFile(await join(folder, `draw-asset-${id}`), bytes, {
          createNew: true,
        });
        return { src: `asset:draw-folder:${id}` };
      }
    },
    resolve: (asset) => resolveWorkspaceAsset(folder, asset),
  };
}

export async function portableSnapshot(folder: string, snapshot: TLEditorSnapshot) {
  const records = { ...snapshot.document.store };
  await Promise.all(Object.values(records).map(async (record) => {
    if (
      record.typeName !== "asset" ||
      record.type === "bookmark" ||
      !record.props.src?.match(ASSET_SOURCE)
    ) return;
    const copy = structuredClone(record);
    copy.props.src = await resolveWorkspaceAsset(folder, record);
    records[record.id] = copy;
  }));
  return { ...snapshot, document: { ...snapshot.document, store: records } };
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
