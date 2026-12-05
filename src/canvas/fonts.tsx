import { type TLThemeFont } from "tldraw";
import sources from "./fontSources.json";

declare module "@tldraw/tlschema" {
  interface TLThemeFonts {
    "architects-daughter": TLThemeFont;
    recursive: TLThemeFont;
    "patrick-hand": TLThemeFont;
  }
}

const bundledFonts = import.meta.glob<string>("../assets/bundled-fonts/*.ttf", {
  eager: true,
  import: "default",
  query: "?url",
});

function fontFor(id: keyof typeof sources, sample: string): TLThemeFont {
  const { family, fallback, font } = sources[id];
  const fontFamily = `"${family}", ${fallback}`;

  return {
    fontFamily,
    faces: [{
      family,
      src: {
        url: bundledFonts[`../assets/bundled-fonts/${id}.ttf`] ?? font,
        format: "truetype",
      },
      weight: "normal",
    }],
    icon: <span style={{ fontFamily, fontSize: 14 }} aria-hidden="true">{sample}</span>,
  };
}

export const drawingFonts = {
  "architects-daughter": fontFor("architects-daughter", "Aa"),
  recursive: fontFor("recursive", "Ab"),
  "patrick-hand": fontFor("patrick-hand", "Ab"),
};

export const fontTranslations = {
  en: {
    "font-style.architects-daughter": "Architects Daughter",
    "font-style.recursive": "Recursive Mono Casual",
    "font-style.patrick-hand": "Patrick Hand",
  },
};
