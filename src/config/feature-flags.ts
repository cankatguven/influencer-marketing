/**
 * Feature flags: switch a feature on (true) or off (false) here and save.
 * Nothing else needs to change. To add a flag, add a line and read it with
 * `featureFlags.yourFlag` wherever the feature starts.
 */
export const featureFlags = {
  /**
   * Cosnova presentation.
   * true  → Cosnova logo at the top left, brand menu with essence, Catrice and
   *         INAO by essence, one shared beauty theme, own products and campaigns.
   * false → the original dubme workspace with Aurelia, North Studio and Cosnova.
   * Each mode keeps its own saved data, so switching back and forth loses nothing.
   */
  cosnovaPresentation: true,
};
