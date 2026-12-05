// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Release version consistency check across manifests and the changelog

import packageJson from "../package.json";
import tauriConfig from "../src-tauri/tauri.conf.json";

const cargo = Bun.TOML.parse(await Bun.file(new URL("../src-tauri/Cargo.toml", import.meta.url)).text()) as {
  package: { name: string; version: string };
};
const lock = Bun.TOML.parse(await Bun.file(new URL("../src-tauri/Cargo.lock", import.meta.url)).text()) as {
  package: { name: string; version: string; source?: string }[];
};
const changelog = await Bun.file(new URL("../CHANGELOG.md", import.meta.url)).text();
const version = packageJson.version;

// Match the local Cargo package by name and missing source to exclude registry entries
const files = {
  "src-tauri/tauri.conf.json": tauriConfig.version,
  "src-tauri/Cargo.toml": cargo.package.version,
  "src-tauri/Cargo.lock": lock.package.find(({ name, source }) => name === cargo.package.name && !source)?.version,
  "CHANGELOG.md": changelog.match(/^## (\d+\.\d+\.\d+)(?:\s|$)/m)?.[1],
};

for (const [file, actual] of Object.entries(files)) {
  if (actual !== version) throw new Error(`${file} has version ${actual ?? "missing"}, expected ${version}`);
}

const tag = process.argv[2];
if (tag && tag !== `v${version}`) throw new Error(`Release tag ${tag} must be v${version}`);
console.log(`Draw version ${version} is consistent across the manifests and changelog.`);
