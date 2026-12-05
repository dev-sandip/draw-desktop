// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Build step for packaging Excalidraw fonts and custom font licenses

import { cp, mkdir, readdir } from "node:fs/promises";

const source = new URL("../node_modules/@excalidraw/excalidraw/dist/prod/fonts/", import.meta.url);
const destination = new URL("../public/excalidraw-assets/fonts/", import.meta.url);
const custom = new URL("../src/assets/drawing-fonts/", import.meta.url);
const licenses = new URL("../public/excalidraw-assets/licenses/", import.meta.url);

await Promise.all([mkdir(destination, { recursive: true }), mkdir(licenses, { recursive: true })]);
await Promise.all([
  cp(source, destination, { recursive: true }),
  ...(await readdir(custom)).filter((name) => name.endsWith("-OFL.txt")).map((name) =>
    cp(new URL(name, custom), new URL(name, licenses))
  ),
]);
