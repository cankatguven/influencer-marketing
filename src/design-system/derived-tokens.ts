/**
 * Shared semantic roles, recalculated at every nested theme boundary.
 * Everything mixes toward --surface / --ink, so the same roles work in light and dark.
 */
export const derivedTokens = `
  --accent-soft: color-mix(in oklab, var(--accent) var(--soft-amt), var(--surface));
  --accent-light: color-mix(in oklab, var(--accent) 5%, var(--surface));
  --accent-mid: color-mix(in oklab, var(--accent) 55%, var(--surface));
  --accent-border: color-mix(in oklab, var(--accent) calc(var(--soft-amt) * 2.1), var(--surface));
  --accent-muted: color-mix(in oklab, var(--accent-text) 70%, var(--muted));

  --text: color-mix(in oklab, var(--ink) 78%, var(--surface));
  --muted: color-mix(in oklab, color-mix(in oklab, var(--ink) 70%, var(--tint)) 72%, var(--surface));
  --line: color-mix(in oklab, var(--tint) 20%, var(--surface));
  --line-strong: color-mix(in oklab, var(--tint) 38%, var(--surface));
  --surface-soft: color-mix(in oklab, var(--tint) 3%, var(--surface));
  --surface-muted: color-mix(in oklab, var(--tint) 9%, var(--surface));

  --hero-bg: color-mix(in oklab, var(--accent) var(--hero-tint), var(--surface));
  --hero-bg-end: color-mix(in oklab, var(--accent) calc(var(--hero-tint) * 0.55), var(--surface));
  --orb-highlight: color-mix(in oklab, var(--accent) 4%, var(--surface));
  --orb-light: color-mix(in oklab, var(--accent) 22%, var(--surface));
  --orb-mid: color-mix(in oklab, var(--accent) 45%, var(--surface));
  --orb-dark: color-mix(in oklab, var(--accent) 78%, var(--surface));
  --secondary: color-mix(in oklab, var(--accent) 58%, var(--ai));
  --secondary-soft: color-mix(in oklab, var(--secondary) 11%, var(--surface));

  --ai-soft: color-mix(in oklab, var(--ai) 12%, var(--surface));
  --ai-light: color-mix(in oklab, var(--ai) 5%, var(--surface));
  --ai-border: color-mix(in oklab, var(--ai) 25%, var(--surface));
  --ai-mid: color-mix(in oklab, var(--ai) 45%, var(--surface));
  --ai-text: color-mix(in oklab, var(--ai) 70%, var(--ink));
  --purple: var(--ai);
  --purple-soft: var(--ai-soft);

  --chart: var(--chart-color);
  --chart-secondary: color-mix(in oklab, var(--chart-color) 55%, var(--surface));
  --chart-grid: var(--line);
  --overlay: color-mix(in srgb, color-mix(in srgb, var(--ink) 30%, #08080a) 45%, transparent);
  --image-overlay: #16151c30;
  --glass: color-mix(in srgb, var(--surface) 88%, transparent);
  --glass-soft: color-mix(in srgb, var(--surface) 70%, transparent);

  /* Status colors express meaning, independently of the workspace palette. */
  --success-soft: color-mix(in oklab, var(--success) 12%, var(--surface));
  --success-border: color-mix(in oklab, var(--success) 26%, var(--surface));
  --warning-soft: color-mix(in oklab, var(--amber) 12%, var(--surface));
  --warning-border: color-mix(in oklab, var(--amber) 28%, var(--surface));
  --danger-soft: color-mix(in oklab, var(--danger) 11%, var(--surface));
  --danger-border: color-mix(in oklab, var(--danger) 26%, var(--surface));
`;
