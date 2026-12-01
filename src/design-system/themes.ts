import { derivedTokens } from "./derived-tokens";

type Palette = {
  canvas: string;
  surface: string;
  ink: string;
  /** Hue of borders, quiet fills and neutral text. */
  tint: string;
  accent: string;
  /** Headlines and primary hover. Lighter than accent in dark mode. */
  accentDeep: string;
  accentText: string;
  onAccent: string;
  ai: string;
  /** Accent share (%) in hero and orb gradients. */
  hero: number;
  /** Shadow opacity (%). */
  shadow: number;
  /** Accent share (%) in soft fills; lower for monochrome accents. */
  soft?: number;
  /** Primary hover fill. Defaults to accentDeep. */
  accentHover?: string;
  /** Text on AI fills. Defaults to onAccent. */
  onAi?: string;
  /** Chart strokes. Defaults to accent; set it when the accent is too light for lines. */
  chart?: string;
  /** Focus ring. Defaults to accent. */
  focus?: string;
};

const font = {
  inter: '"Inter Variable", ui-sans-serif, system-ui, sans-serif',
  manrope: '"Manrope Variable", ui-sans-serif, system-ui, sans-serif',
  fraunces: '"Fraunces Variable", Georgia, serif',
  instrument: '"Instrument Serif", "Times New Roman", serif',
  grotesk: '"Space Grotesk Variable", ui-sans-serif, system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
  archivo: '"Archivo Variable", "Arial Narrow", sans-serif',
  bricolage: '"Bricolage Grotesque Variable", ui-sans-serif, sans-serif',
};

/**
 * A personality is more than a palette: it owns typography, shape, rhythm and
 * both color schemes. Add one here and settings, onboarding and CSS follow.
 */
export const themes = [
  {
    id: "essential",
    name: "Essential",
    sector: "Any industry",
    description: "Clean, neutral and quietly professional.",
    fonts: "Inter",
    industries: [] as string[],
    light: {
      canvas: "#f7f7f8",
      surface: "#ffffff",
      ink: "#18181b",
      tint: "#71717a",
      accent: "#18181b",
      accentDeep: "#09090b",
      accentText: "#27272a",
      onAccent: "#ffffff",
      ai: "#5b5bd6",
      hero: 0,
      shadow: 5,
      soft: 6,
    },
    dark: {
      canvas: "#09090b",
      surface: "#131316",
      ink: "#f4f4f5",
      tint: "#a1a1aa",
      accent: "#f4f4f5",
      accentDeep: "#ffffff",
      accentText: "#e4e4e7",
      onAccent: "#09090b",
      ai: "#9496f7",
      hero: 0,
      shadow: 40,
      soft: 10,
    },
    tokens: {
      "font-body": font.inter,
      "font-display": font.inter,
      "font-accent": font.inter,
      "font-label": font.inter,
      "display-weight": "620",
      "display-tracking": "-0.035em",
      "display-transform": "none",
      "display-stretch": "100%",
      "display-variation": "normal",
      "display-adjust": "none",
      "accent-weight": "620",
      "accent-style": "normal",
      "accent-scale": "1",
      "title-weight": "600",
      "label-weight": "600",
      "label-tracking": "0.08em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-body)",
      "btn-weight": "560",
      "btn-tracking": "0",
      "btn-transform": "none",
      "r-xs": "4px",
      "r-sm": "7px",
      "r-md": "10px",
      "r-lg": "14px",
      "r-btn": "7px",
      "r-art": "14px",
    },
  },
  {
    id: "ritual",
    name: "Ritual",
    sector: "Beauty & wellness",
    description: "Soft, warm and sensorial.",
    fonts: "Fraunces · Manrope",
    industries: ["Beauty & wellness"],
    light: {
      canvas: "#faf5f2",
      surface: "#fffdfb",
      ink: "#3b2a2f",
      tint: "#a38b87",
      accent: "#9a4c60",
      accentDeep: "#6c3142",
      accentText: "#86404f",
      onAccent: "#ffffff",
      ai: "#87609c",
      hero: 16,
      shadow: 7,
    },
    dark: {
      canvas: "#161012",
      surface: "#1f1719",
      ink: "#f6ebe9",
      tint: "#b49c98",
      accent: "#e39aab",
      accentDeep: "#f7d3db",
      accentText: "#eeb1bf",
      onAccent: "#2a1218",
      ai: "#c8a5dc",
      hero: 18,
      shadow: 45,
    },
    tokens: {
      "font-body": font.manrope,
      "font-display": font.fraunces,
      "font-accent": font.fraunces,
      "font-label": font.manrope,
      "display-weight": "380",
      "display-tracking": "-0.02em",
      "display-transform": "none",
      "display-stretch": "100%",
      "display-variation": '"SOFT" 100, "opsz" 72',
      "display-adjust": "none",
      "accent-weight": "340",
      "accent-style": "italic",
      "accent-scale": "1.18",
      "title-weight": "650",
      "label-weight": "650",
      "label-tracking": "0.14em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-body)",
      "btn-weight": "620",
      "btn-tracking": "0.01em",
      "btn-transform": "none",
      "r-xs": "7px",
      "r-sm": "11px",
      "r-md": "18px",
      "r-lg": "24px",
      "r-btn": "999px",
      "r-art": "120px",
    },
  },
  {
    id: "atelier",
    name: "Atelier",
    sector: "Fashion & lifestyle",
    description: "Editorial, refined and monochrome.",
    fonts: "Instrument Serif · Inter",
    industries: ["Fashion & lifestyle"],
    light: {
      canvas: "#f3f0eb",
      surface: "#fbfaf7",
      ink: "#121212",
      tint: "#8a8378",
      accent: "#121212",
      accentDeep: "#000000",
      accentText: "#121212",
      onAccent: "#fbfaf7",
      ai: "#6a5c86",
      hero: 0,
      shadow: 0,
      soft: 6,
    },
    dark: {
      canvas: "#0d0c0b",
      surface: "#151412",
      ink: "#eeeae3",
      tint: "#9e978b",
      accent: "#eeeae3",
      accentDeep: "#ffffff",
      accentText: "#eeeae3",
      onAccent: "#121212",
      ai: "#b6a8d6",
      hero: 0,
      shadow: 0,
      soft: 10,
    },
    tokens: {
      "font-body": font.inter,
      "font-display": font.instrument,
      "font-accent": font.instrument,
      "font-label": font.inter,
      "display-weight": "400",
      "display-tracking": "-0.01em",
      "display-transform": "none",
      "display-stretch": "100%",
      "display-variation": "normal",
      "display-adjust": "0.62",
      "accent-weight": "400",
      "accent-style": "italic",
      "accent-scale": "1.2",
      "title-weight": "560",
      "label-weight": "500",
      "label-tracking": "0.22em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-body)",
      "btn-weight": "540",
      "btn-tracking": "0.14em",
      "btn-transform": "uppercase",
      "r-xs": "0px",
      "r-sm": "2px",
      "r-md": "2px",
      "r-lg": "3px",
      "r-btn": "0px",
      "r-art": "0px",
    },
  },
  {
    id: "circuit",
    name: "Circuit",
    sector: "Technology & electronics",
    description: "Engineered, sharp and always on.",
    fonts: "Space Grotesk · JetBrains Mono · Inter",
    industries: ["Technology & electronics"],
    light: {
      canvas: "#eceef0",
      surface: "#ffffff",
      ink: "#0d0f12",
      tint: "#6b7178",
      accent: "#c4f135",
      accentDeep: "#0d0f12",
      accentText: "#1b1f24",
      onAccent: "#0d0f12",
      accentHover: "#b2e01c",
      ai: "#7357ff",
      onAi: "#ffffff",
      chart: "#5f8a00",
      focus: "#0d0f12",
      hero: 0,
      shadow: 7,
    },
    dark: {
      canvas: "#08090b",
      surface: "#111316",
      ink: "#eef0f2",
      tint: "#8a9099",
      accent: "#c4f135",
      accentDeep: "#ffffff",
      accentText: "#d5f86b",
      onAccent: "#0d0f12",
      accentHover: "#d6ff57",
      ai: "#a08cff",
      onAi: "#0d0f12",
      hero: 0,
      shadow: 50,
    },
    tokens: {
      "font-body": font.inter,
      "font-display": font.grotesk,
      "font-accent": font.grotesk,
      "font-label": font.mono,
      "display-weight": "700",
      "display-tracking": "-0.045em",
      "display-transform": "none",
      "display-stretch": "100%",
      "display-variation": "normal",
      "display-adjust": "none",
      "accent-weight": "700",
      "accent-style": "normal",
      "accent-scale": "1",
      "title-weight": "650",
      "label-weight": "500",
      "label-tracking": "0.06em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-label)",
      "btn-weight": "600",
      "btn-tracking": "0.04em",
      "btn-transform": "uppercase",
      "r-xs": "2px",
      "r-sm": "4px",
      "r-md": "6px",
      "r-lg": "10px",
      "r-btn": "4px",
      "r-art": "6px",
    },
  },
  {
    id: "kinetic",
    name: "Kinetic",
    sector: "Sports & fitness",
    description: "Bold, fast and full of energy.",
    fonts: "Archivo Condensed · Archivo",
    industries: ["Sports & fitness"],
    light: {
      canvas: "#f1f1ee",
      surface: "#ffffff",
      ink: "#111111",
      tint: "#6f6f69",
      accent: "#d63c06",
      accentDeep: "#111111",
      accentText: "#bf3504",
      onAccent: "#ffffff",
      ai: "#3c4ccc",
      hero: 0,
      shadow: 6,
    },
    dark: {
      canvas: "#0a0a0a",
      surface: "#151515",
      ink: "#f5f5f2",
      tint: "#91918a",
      accent: "#ff5b1f",
      accentDeep: "#ffffff",
      accentText: "#ff7c4a",
      onAccent: "#0a0a0a",
      ai: "#8f9cff",
      hero: 0,
      shadow: 45,
    },
    tokens: {
      "font-body": font.archivo,
      "font-display": font.archivo,
      "font-accent": font.archivo,
      "font-label": font.archivo,
      "display-weight": "800",
      "display-tracking": "-0.005em",
      "display-transform": "uppercase",
      "display-stretch": "72%",
      "display-variation": "normal",
      "display-adjust": "none",
      "accent-weight": "850",
      "accent-style": "italic",
      "accent-scale": "1",
      "title-weight": "700",
      "label-weight": "700",
      "label-tracking": "0.1em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-body)",
      "btn-weight": "750",
      "btn-tracking": "0.06em",
      "btn-transform": "uppercase",
      "r-xs": "2px",
      "r-sm": "3px",
      "r-md": "4px",
      "r-lg": "6px",
      "r-btn": "3px",
      "r-art": "4px",
    },
  },
  {
    id: "harvest",
    name: "Harvest",
    sector: "Food, drink & hospitality",
    description: "Fresh, generous and down to earth.",
    fonts: "Bricolage Grotesque · Manrope",
    industries: ["Food & beverage", "Travel & hospitality"],
    light: {
      canvas: "#f8f4ea",
      surface: "#fffdf7",
      ink: "#29291b",
      tint: "#8f8a6d",
      accent: "#4e6a29",
      accentDeep: "#32451a",
      accentText: "#435c21",
      onAccent: "#fffdf7",
      ai: "#7d5a94",
      hero: 14,
      shadow: 7,
    },
    dark: {
      canvas: "#10110b",
      surface: "#191a12",
      ink: "#f1eedf",
      tint: "#a7a285",
      accent: "#a8c46a",
      accentDeep: "#d7e7aa",
      accentText: "#bad280",
      onAccent: "#151a0a",
      ai: "#c4a4db",
      hero: 14,
      shadow: 45,
    },
    tokens: {
      "font-body": font.manrope,
      "font-display": font.bricolage,
      "font-accent": font.fraunces,
      "font-label": font.manrope,
      "display-weight": "680",
      "display-tracking": "-0.03em",
      "display-transform": "none",
      "display-stretch": "92%",
      "display-variation": "normal",
      "display-adjust": "none",
      "accent-weight": "420",
      "accent-style": "italic",
      "accent-scale": "1.12",
      "title-weight": "700",
      "label-weight": "700",
      "label-tracking": "0.12em",
      "label-transform": "uppercase",
      "btn-font": "var(--font-body)",
      "btn-weight": "700",
      "btn-tracking": "0",
      "btn-transform": "none",
      "r-xs": "6px",
      "r-sm": "10px",
      "r-md": "16px",
      "r-lg": "22px",
      "r-btn": "12px",
      "r-art": "90px",
    },
  },
] as const satisfies readonly {
  id: string;
  name: string;
  sector: string;
  description: string;
  fonts: string;
  industries: string[];
  light: Palette;
  dark: Palette;
  tokens: Record<string, string>;
}[];

export type Theme = (typeof themes)[number]["id"];
export type ColorScheme = "light" | "dark" | "system";
export const defaultTheme: Theme = "essential";

const themeIds = new Set<string>(themes.map((t) => t.id));
const legacyThemes: Record<string, Theme> = {
  forest: "harvest",
  rose: "ritual",
  iris: "ritual",
  cobalt: "circuit",
  graphite: "essential",
};

export function normalizeTheme(id: string | undefined): Theme {
  if (id && themeIds.has(id)) return id as Theme;
  return (id && legacyThemes[id]) || defaultTheme;
}

export function recommendedTheme(industry: string): Theme {
  return (
    themes.find((t) => (t.industries as readonly string[]).includes(industry))
      ?.id ?? defaultTheme
  );
}

const status = {
  light: { success: "#2f7a50", amber: "#94651f", danger: "#b23a3c", onImage: "#ffffff", scheme: "light" },
  dark: { success: "#5cc28c", amber: "#e1a853", danger: "#f07a7a", onImage: "#ffffff", scheme: "dark" },
};

function paletteCSS(p: Palette, mode: "light" | "dark") {
  const s = status[mode];
  return [
    `--canvas:${p.canvas}`,
    `--surface:${p.surface}`,
    `--ink:${p.ink}`,
    `--tint:${p.tint}`,
    `--accent:${p.accent}`,
    `--accent-deep:${p.accentDeep}`,
    `--accent-text:${p.accentText}`,
    `--on-accent:${p.onAccent}`,
    `--accent-hover:${p.accentHover ?? p.accentDeep}`,
    `--on-ai:${p.onAi ?? p.onAccent}`,
    `--chart-color:${p.chart ?? p.accent}`,
    `--focus-ring:${p.focus ?? p.accent}`,
    `--ai:${p.ai}`,
    `--hero-tint:${p.hero}%`,
    `--soft-amt:${p.soft ?? 13}%`,
    `--shadow-color:color-mix(in srgb,${mode === "dark" ? "#000" : p.ink} ${p.shadow}%,transparent)`,
    `--shadow-strong:color-mix(in srgb,${mode === "dark" ? "#000" : p.ink} ${Math.min(80, p.shadow * 3 + 8)}%,transparent)`,
    `--success:${s.success}`,
    `--amber:${s.amber}`,
    `--danger:${s.danger}`,
    `--on-image:${s.onImage}`,
    `color-scheme:${s.scheme}`,
  ].join(";");
}

/** Only trusted source-code themes are serialized; never tenant-entered CSS. */
export const themeStyles = themes
  .map((t) => {
    const root = t.id === defaultTheme;
    const tokens = Object.entries(t.tokens)
      .map(([k, v]) => `--${k}:${v}`)
      .join(";");
    const dark = `${root ? ":root[data-scheme=dark]," : ""}.scheme-dark.theme-${t.id},.scheme-dark .theme-${t.id}`;
    return [
      `${root ? ":root," : ""}.theme-${t.id}{${tokens};${paletteCSS(t.light, "light")}}`,
      `${dark}{${paletteCSS(t.dark, "dark")}}`,
      `.scheme-dark .scheme-light.theme-${t.id},.scheme-dark .scheme-light .theme-${t.id}{${paletteCSS(t.light, "light")}}`,
    ].join("\n");
  })
  .join("\n");

export const themeBoundarySelector =
  ":root," + themes.map((t) => `.theme-${t.id}`).join(",");

export const workspaceThemeCSS = `${themeStyles}\n${themeBoundarySelector}{${derivedTokens}}`;
