import { icons as logos } from "@iconify-json/logos";
import brands from "../src/canvas/diagramLogos.json";

const icons = Object.fromEntries(Object.keys(brands).map((key) => {
  const icon = logos.icons[key];
  if (!icon) throw new Error(`Missing diagram icon ${key}`);
  return [key, { body: icon.body, width: icon.width ?? logos.width ?? 16, height: icon.height ?? logos.height ?? 16 }];
}));

await Bun.write(new URL("../public/diagram-logos.json", import.meta.url), JSON.stringify(icons));
