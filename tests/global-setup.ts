import { request, type FullConfig } from "@playwright/test";

export const ACCESS_STATE = "test-results/.access-state.json";

/** Signs in once through the demo gate and shares the cookie with every test. */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL!;
  // Same temporary credentials as src/lib/access-gate.ts.
  const username = "agency";
  const password = "adminDemo*$";
  const context = await request.newContext({ baseURL });
  const response = await context.post("/api/access", {
    form: { username, password, from: "/" },
    maxRedirects: 0,
  });
  if (response.status() !== 303 || (response.headers().location ?? "").includes("/access"))
    throw new Error(`Demo sign-in failed (status ${response.status()}).`);
  await context.storageState({ path: ACCESS_STATE });
  await context.dispose();
}
