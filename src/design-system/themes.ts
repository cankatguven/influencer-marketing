import { derivedTokens } from "./derived-tokens";
/** Add a palette here: settings, previews, CSS boundaries and Theme all follow it. */
export const themes = [
  {
    id: "forest",
    name: "Quiet Forest",
    description: "Warm, grounded, considered.",
    accent: "#28634f",
    deep: "#204e3f",
    ai: "#73598f",
  },
  {
    id: "cobalt",
    name: "Open Sky",
    description: "Clear, confident, contemporary.",
    accent: "#355fc6",
    deep: "#243f86",
    ai: "#6655a5",
  },
  {
    id: "iris",
    name: "Soft Iris",
    description: "Expressive, thoughtful, fresh.",
    accent: "#7657aa",
    deep: "#513775",
    ai: "#565da0",
  },
  {
    id: "rose",
    name: "Modern Rose",
    description: "Warm, bold, a little playful.",
    accent: "#a94b70",
    deep: "#76344f",
    ai: "#8b517d",
  },
  {
    id: "graphite",
    name: "Studio Mono",
    description: "Quietly precise. Always timeless.",
    accent: "#454b54",
    deep: "#272c34",
    ai: "#596477",
  },
] as const;

export type Theme = (typeof themes)[number]["id"];
export const defaultTheme: Theme = "forest";

/** Only trusted source-code palettes are serialized; never tenant-entered CSS. */
export const themeStyles = themes
  .map(
    (theme) =>
      `${theme.id === defaultTheme ? ":root," : ""}.theme-${theme.id}{--accent:${theme.accent};--accent-deep:${theme.deep};--ai:${theme.ai}}`,
  )
  .join("\n");

export const themeBoundarySelector =
  ":root," + themes.map((t) => `.theme-${t.id}`).join(",");

export const workspaceThemeCSS = `${themeStyles}\n${themeBoundarySelector}{${derivedTokens}}`;
