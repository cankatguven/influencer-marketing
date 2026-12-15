import { featureFlags } from "@/config/feature-flags";

/**
 * Neutral first-paint placeholder shaped like the workspace (sidebar, top bar, page),
 * so loading reads as the app settling in rather than a separate splash screen.
 * It reuses the real layout classes, so breakpoints match the loaded app.
 */
export function AppSkeleton({ bare = false }: { bare?: boolean }) {
  const page = (
    <main className="main-content app-skeleton-page">
      <span className="sk sk-eyebrow" />
      <span className="sk sk-title" />
      <span className="sk sk-text" />
      <div className="app-skeleton-row">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="sk sk-card" />
        ))}
      </div>
      <span className="sk sk-panel" />
    </main>
  );
  return (
    <div className="app app-skeleton" role="status" aria-label="Loading your workspace">
      {bare ? (
        page
      ) : (
        <>
          <aside
            className={`sidebar ${featureFlags.cosnovaPresentation ? "client-sidebar" : ""}`}
            aria-hidden="true"
          >
            <span className="sk sk-brand" />
            <span className="sk sk-switch" />
            {[72, 58, 66, 52, 60, 70, 56, 62].map((width, i) => (
              <span key={i} className="sk sk-nav" style={{ width: `${width}%` }} />
            ))}
          </aside>
          <div className="workspace-main" aria-hidden="true">
            <header className="topbar">
              <span className="sk sk-crumb" />
              <span className="app-skeleton-actions">
                <span className="sk sk-dot" />
                <span className="sk sk-dot" />
                <span className="sk sk-pill" />
              </span>
            </header>
            {page}
          </div>
        </>
      )}
    </div>
  );
}
