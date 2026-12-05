// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Build step for packaging the curated technology icon catalog

import { icons as logos } from "@iconify-json/logos";
import brands from "../src/canvas/diagramLogos.json";

// Bundle only the curated logos so the picker can load them locally
const icons = Object.fromEntries(Object.keys(brands).map((key) => {
  const icon = logos.icons[key];
  if (!icon) throw new Error(`Missing diagram icon ${key}`);
  return [key, { body: icon.body, width: icon.width ?? logos.width ?? 16, height: icon.height ?? logos.height ?? 16 }];
}));

await Bun.write(new URL("../public/diagram-logos.json", import.meta.url), JSON.stringify(icons));
