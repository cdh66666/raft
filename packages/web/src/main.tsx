/**
 * Auth-gated dynamic bootstrap entry for Raft Web.
 *
 * Unauthenticated visitors on `/` or `/login` (with no landing/callback query
 * params and not inside Raft Desktop) load only the ~6 KB lightweight login
 * module first — keeping the pre-login first screen well under 250 KB gzip.
 * Authenticated users and all other routes dynamically load `appBoot.tsx`
 * immediately with zero behavior change.
 */

const SIGN_IN_PATHS = new Set(["/", "/login"]);
const SKIP_PARAMS = [
  "reset",
  "revoke_device_login",
  "second_factor_recovery",
  "cancel_second_factor_recovery",
  "cancel_account_deletion",
  "invite",
  "verify",
  "auth_callback",
];

function shouldUseLightweightLogin(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { raftDesktop?: unknown }).raftDesktop) return false;
  let hasToken = false;
  try {
    hasToken = Boolean(localStorage.getItem("slock_access_token"));
  } catch {
    hasToken = false;
  }
  if (hasToken) return false;
  const normalizedPath = window.location.pathname.replace(/(.)\/+$/, "$1");
  if (!SIGN_IN_PATHS.has(normalizedPath)) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("embed") === "raft-settings-v1") return false;
  return !SKIP_PARAMS.some((name) => params.has(name));
}

import type { FullAppBootHandoff } from "./appBoot";

const loadFullApp = (handoff?: FullAppBootHandoff) =>
  import("./appBoot").then(({ bootFullApp }) => bootFullApp(handoff));

if (shouldUseLightweightLogin()) {
  void import("./boot/lightweightLogin").then(({ mountLightweightLogin }) => {
    mountLightweightLogin(loadFullApp);
  });
} else {
  void loadFullApp();
}

