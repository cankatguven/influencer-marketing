# Navigation and draft state

Three kinds of state have different owners:

| State | Owner | Examples |
| --- | --- | --- |
| Where the user is | URL and browser history | Wizard step, campaign tab, selected conversation, creator collaboration, list filters |
| Work not submitted yet | Tab-scoped session drafts | Campaign form, brief, message, script, review feedback, product analysis |
| Committed business data | Workspace store | Created campaign, submitted script, approval, payment |

## Adding a screen

Use `useQueryState` from `src/hooks/use-navigation-state.ts` for a meaningful navigable selection. Provide allowed values for finite choices. It reads `useSearchParams`, including Back/Forward and refresh. Its setter uses Next.js's integrated native history API without remounting the route or resetting scroll.

```tsx
const [tab, setTab] = useQueryState("tab", "Overview", {
  values: ["Overview", "Brief", "Creators"],
});
const [search, setSearch] = useQueryState("q", "", { mode: "replace" });
```

Use `push` for deliberate navigation. Use `replace` for typing and URL normalization, so each keystroke does not create a Back stop. Use `updateQuery({...})` to change related parameters atomically; for example, changing a review tab also clears its selected campaign and creator. Keep existing deep-link parameters compatible. Never put form contents or payment details in URLs.

Use `useSessionState` for serializable unfinished work. Keys must include tenant and entity identity, plus stage/version where a new submission invalidates an earlier draft. Conversation drafts belong to each conversation, not the whole inbox.

```tsx
const [message, setMessage] = useSessionState(
  `message:${tenant.id}:${campaign.id}:${creator.id}:text`, "",
);
```

Writes are synchronous, so navigating immediately after editing cannot race an effect that saves the draft. Storage is isolated in `src/infrastructure/session-drafts.ts`. Session storage preserves drafts across reloads in the same tab; blocked storage falls back to memory for in-app navigation. Closing the tab ends this draft session. `Reset demo` clears these drafts as well as business data. Do not persist file objects, consent side effects, or payment execution in this store.

## Wizards

`useFlowNavigation` gives each new wizard a `flow` ID in the URL, a scoped draft key and named steps. It adds the ID with `replace`, then pushes step changes. Campaign drafts include the tenant ID; a fresh creation URL starts a separate draft. Returning to the historical URL restores the original one.

Feature validation determines the furthest accessible step. A URL requesting a later step without the required data is normalized to the first incomplete step. Going back retains edited values; it does not undo submitted business actions.

After creation, `finish(destination)` records completion and replaces the current wizard entry with its result. Earlier wizard entries redirect to that result instead of allowing another submission. This guard is a demo navigation safeguard, not server-side idempotency or authentication.

## Integration rules

- Keep the `Suspense` boundary outside `StoreProvider` in `src/app/providers.tsx`. URL hooks require a boundary; placing it inside a provider whose mount effect restores state can race hydration.
- Let Next.js handle route scroll restoration. Do not add a global `scrollTo(0, 0)` on pathname changes; it overrides Back navigation.
- Remove one-time effects that copy query parameters into local state. They fail when history changes without a remount.
- Clear transient confirmations and stale AI checks when the reviewed entity/version changes. Preserve unfinished text under its own scoped key.
- Session drafts are not cross-device storage. A shared wizard URL alone does not carry its form contents.

Focused regressions: `npm exec -- playwright test tests/navigation.spec.ts tests/intelligence.spec.ts`.
