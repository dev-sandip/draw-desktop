import { DEFAULT_THEME, type TLTheme, type TLThemes } from "tldraw";
import { drawingFonts } from "./fonts";

const quietTheme: TLTheme = {
  ...DEFAULT_THEME,
  id: "default",
  fonts: { ...DEFAULT_THEME.fonts, ...drawingFonts },
  colors: {
    ...DEFAULT_THEME.colors,
    dark: {
      ...DEFAULT_THEME.colors.dark,
      background: "#050505",
      negativeSpace: "#050505",
      text: "#f4f4f5",
      solid: "#171717",
      cursor: "#ffffff",
      noteBorder: "#303030",
      selectionStroke: "#a78bfa",
      selectionFill: "#a78bfa22",
      selectedContrast: "#ffffff",
      brushStroke: "#a78bfa",
      brushFill: "#a78bfa22",
      snap: "#a78bfa",
      laser: "#fb7185",
    },
  },
};

export const themes: Partial<TLThemes> = { default: quietTheme };
