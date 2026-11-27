/** Font files are bundled in app/layout.tsx; no external font requests. */
export const fonts = [
  { id: "inter", name: "Inter", sample: "Clear & considered", font: "Inter Variable" },
  { id: "manrope", name: "Manrope", sample: "Warm & contemporary", font: "Manrope Variable" },
  { id: "editorial", name: "Editorial", sample: "A little more character", font: "Newsreader Variable" },
] as const;
