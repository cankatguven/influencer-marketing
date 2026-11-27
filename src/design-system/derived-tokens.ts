/** Shared semantic roles, recalculated at every nested theme boundary. */
export const derivedTokens = `
  --accent-soft: color-mix(in srgb, var(--accent) 14%, white);
  --accent-light: color-mix(in srgb, var(--accent) 5%, white);
  --accent-mid: color-mix(in srgb, var(--accent) 58%, white);
  --accent-border: color-mix(in srgb, var(--accent) 28%, white);
  --accent-muted: color-mix(in srgb, var(--accent) 75%, #65616b);
  --accent-text: color-mix(in srgb, var(--accent) 92%, black);
  --on-accent: #fff;

  --ink: color-mix(in srgb, var(--accent-deep) 28%, #24232a);
  --text: color-mix(in srgb, var(--accent-deep) 18%, #55535b);
  --muted: color-mix(in srgb, var(--accent-deep) 12%, #72717a);
  --line: color-mix(in srgb, var(--accent) 14%, white);
  --line-strong: color-mix(in srgb, var(--accent) 30%, white);
  --canvas: color-mix(in srgb, var(--accent) 4%, white);
  --surface: #fff;
  --surface-soft: color-mix(in srgb, var(--accent) 2%, white);
  --surface-muted: color-mix(in srgb, var(--accent) 7%, white);

  --hero-bg: color-mix(in srgb, var(--accent) 17%, white);
  --hero-bg-end: color-mix(in srgb, var(--accent) 10%, white);
  --orb-highlight: color-mix(in srgb, var(--accent) 5%, white);
  --orb-light: color-mix(in srgb, var(--accent) 23%, white);
  --orb-mid: color-mix(in srgb, var(--accent) 45%, white);
  --orb-dark: color-mix(in srgb, var(--accent) 76%, white);
  --secondary: color-mix(in srgb, var(--accent) 58%, var(--ai));
  --secondary-soft: color-mix(in srgb, var(--secondary) 12%, white);

  --ai-soft: color-mix(in srgb, var(--ai) 10%, white);
  --ai-light: color-mix(in srgb, var(--ai) 4%, white);
  --ai-border: color-mix(in srgb, var(--ai) 22%, white);
  --ai-mid: color-mix(in srgb, var(--ai) 43%, white);
  --ai-text: color-mix(in srgb, var(--ai) 55%, #58515f);
  --purple: var(--ai);
  --purple-soft: var(--ai-soft);

  --chart: var(--accent);
  --chart-secondary: var(--accent-mid);
  --chart-grid: var(--line);
  --shadow-color: color-mix(in srgb, var(--accent-deep) 10%, transparent);
  --shadow-strong: color-mix(in srgb, var(--accent-deep) 22%, transparent);
  --overlay: color-mix(in srgb, var(--ink) 38%, transparent);
  --image-overlay: #16151c30;
  --glass: color-mix(in srgb, var(--surface) 90%, transparent);
  --glass-soft: color-mix(in srgb, var(--surface) 72%, transparent);

  /* Status colors express meaning, independently of the workspace palette. */
  --success: #347352;
  --success-soft: #eaf5ee;
  --success-border: #cce4d4;
  --amber: #936526;
  --warning-soft: #fcf3e4;
  --warning-border: #ecdab9;
  --danger: #ad4546;
  --danger-soft: #fcecec;
  --danger-border: #efcccc;
`;
