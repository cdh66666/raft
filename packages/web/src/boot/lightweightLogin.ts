/**
 * Lightweight unauthenticated sign-in screen for `/` and `/login`.
 * Keeps the pre-login first screen well under 250 KB gzip by deferring the
 * ~1.9 MB app-shell, vendor bundles, full i18n catalogs, and app-shell CSS
 * until the user actually signs in (or requests register / forgot / SSO / 2FA).
 */

type LocaleKey = "zh-cn" | "zh-tw" | "en";

interface Copy {
  title: string;
  subtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  submit: string;
  submitting: string;
  entering: string;
  forgot: string;
  register: string;
  moreMethods: string;
  errEmpty: string;
  errEmail: string;
  errNetwork: string;
  errInvalid: string;
}

const COPY: Record<LocaleKey, Copy> = {
  "zh-cn": {
    title: "登录 Raft",
    subtitle: "输入邮箱和密码继续",
    emailLabel: "邮箱",
    emailPlaceholder: "name@example.com",
    passwordLabel: "密码",
    passwordPlaceholder: "请输入密码",
    submit: "登录",
    submitting: "正在登录…",
    entering: "登录成功，正在进入工作区…",
    forgot: "忘记密码？",
    register: "创建账号",
    moreMethods: "SSO / 通行密钥 / 其他登录方式",
    errEmpty: "请输入邮箱和密码",
    errEmail: "请输入有效的邮箱地址",
    errNetwork: "网络请求失败，请检查网络后重试",
    errInvalid: "邮箱或密码不正确",
  },
  "zh-tw": {
    title: "登入 Raft",
    subtitle: "輸入電子郵件與密碼繼續",
    emailLabel: "電子郵件",
    emailPlaceholder: "name@example.com",
    passwordLabel: "密碼",
    passwordPlaceholder: "請輸入密碼",
    submit: "登入",
    submitting: "正在登入…",
    entering: "登入成功，正在進入工作區…",
    forgot: "忘記密碼？",
    register: "建立帳號",
    moreMethods: "SSO / 通行密鑰 / 其他登入方式",
    errEmpty: "請輸入電子郵件與密碼",
    errEmail: "請輸入有效的電子郵件地址",
    errNetwork: "網路連線失敗，請稍後再試",
    errInvalid: "電子郵件或密碼不正確",
  },
  en: {
    title: "Sign in to Raft",
    subtitle: "Enter your email and password to continue",
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    submit: "Sign in",
    submitting: "Signing in…",
    entering: "Signed in, loading workspace…",
    forgot: "Forgot password?",
    register: "Create account",
    moreMethods: "SSO / Passkey / More sign-in options",
    errEmpty: "Please enter your email and password",
    errEmail: "Please enter a valid email address",
    errNetwork: "Network error. Please check your connection and try again.",
    errInvalid: "Invalid email or password",
  },
};

function readInitialLocale(): LocaleKey {
  const attr = (document.documentElement.getAttribute("data-boot-locale") || "").toLowerCase();
  if (attr === "zh-cn") return "zh-cn";
  if (attr === "zh-tw") return "zh-tw";
  if (attr.startsWith("zh")) return "zh-cn";
  return "en";
}

function readBootConfig(): { api: string; version: string } {
  try {
    const raw = document.getElementById("raft-boot-prefetch")?.textContent || "null";
    const parsed = JSON.parse(raw) as { api?: string; version?: string } | null;
    if (parsed && typeof parsed.api === "string" && parsed.api) {
      const api = parsed.api.startsWith("/") ? `${location.origin}${parsed.api}` : parsed.api;
      return { api: api.replace(/\/$/, ""), version: typeof parsed.version === "string" ? parsed.version : "web" };
    }
  } catch {
    // Fallback to same-origin /api
  }
  return { api: `${location.origin}/api`, version: "web" };
}

const STYLE_ID = "raft-lite-login-style";

const LITE_CSS = `
.rl-wrap{min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 16px;background:var(--rl-bg);color:var(--rl-fg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}
html.light .rl-wrap,html:not(.dark) .rl-wrap{--rl-bg:#f7f7f5;--rl-card:#ffffff;--rl-border:#e5e5e0;--rl-fg:#141413;--rl-mut:#686862;--rl-in-bg:#ffffff;--rl-in-bd:#d4d4ce;--rl-btn-bg:#141413;--rl-btn-fg:#ffffff;--rl-err-bg:#fef2f2;--rl-err-bd:#fecaca;--rl-err-fg:#b91c1c}
html.dark .rl-wrap{--rl-bg:#0d0d0b;--rl-card:#161614;--rl-border:#2a2a26;--rl-fg:#f5f5f2;--rl-mut:#a0a098;--rl-in-bg:#1e1e1b;--rl-in-bd:#34342f;--rl-btn-bg:#ffd440;--rl-btn-fg:#141413;--rl-err-bg:#2a1215;--rl-err-bd:#5c1d24;--rl-err-fg:#fca5a5}
.rl-top{position:fixed;top:14px;right:16px;display:flex;gap:6px;z-index:10}
.rl-lang{background:var(--rl-card);color:var(--rl-fg);border:1px solid var(--rl-border);border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer}
.rl-card{width:100%;max-width:400px;background:var(--rl-card);border:1px solid var(--rl-border);border-radius:16px;padding:28px 24px;box-shadow:0 8px 30px rgba(0,0,0,.08)}
.rl-brand{display:flex;align-items:center;gap:10px;margin-bottom:20px}
.rl-logo{width:32px;height:32px;border-radius:8px;background:#ffd440;color:#141413;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;letter-spacing:-.5px}
.rl-h1{font-size:22px;font-weight:700;margin:0 0 4px}
.rl-sub{font-size:14px;color:var(--rl-mut);margin:0 0 20px}
.rl-err{display:none;background:var(--rl-err-bg);border:1px solid var(--rl-err-bd);color:var(--rl-err-fg);border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:16px;line-height:1.45}
.rl-err.show{display:block}
.rl-field{margin-bottom:14px}
.rl-label{display:block;font-size:13px;font-weight:600;margin-bottom:6px}
.rl-input{width:100%;box-sizing:border-box;height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--rl-in-bd);background:var(--rl-in-bg);color:var(--rl-fg);font-size:15px;outline:none}
.rl-input:focus{border-color:#ffd440;box-shadow:0 0 0 2px rgba(255,212,64,.3)}
.rl-submit{width:100%;height:44px;margin-top:6px;border:0;border-radius:10px;background:var(--rl-btn-bg);color:var(--rl-btn-fg);font-size:15px;font-weight:700;cursor:pointer}
.rl-submit:disabled{opacity:.65;cursor:wait}
.rl-links{display:flex;justify-content:space-between;margin-top:16px;font-size:13px}
.rl-link{background:none;border:0;padding:0;color:var(--rl-mut);cursor:pointer;text-decoration:underline;font-size:13px}
.rl-link:hover{color:var(--rl-fg)}
.rl-more{display:block;width:100%;margin-top:14px;padding:10px;border-radius:10px;border:1px solid var(--rl-border);background:transparent;color:var(--rl-fg);font-size:13px;cursor:pointer;text-align:center}
.rl-more:hover{background:rgba(128,128,128,.08)}
`;

export interface LightweightLoginHandoff {
  secondFactorBody?: unknown;
  email?: string;
}

export function mountLightweightLogin(bootFullApp: (handoff?: LightweightLoginHandoff) => Promise<void>): void {
  const root = document.getElementById("root");
  if (!root) {
    void bootFullApp();
    return;
  }

  let styleEl = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = STYLE_ID;
    styleEl.textContent = LITE_CSS;
    document.head.appendChild(styleEl);
  }

  let locale: LocaleKey = readInitialLocale();
  const cfg = readBootConfig();
  let busy = false;
  let errorMsg = "";
  let statusMsg = "";

  const handoff = (targetPath?: string, state?: LightweightLoginHandoff) => {
    if (busy) return;
    busy = true;
    if (targetPath && window.location.pathname !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
    const styleNode = document.getElementById(STYLE_ID);
    if (styleNode) styleNode.remove();
    void bootFullApp(state);
  };

  const render = () => {
    const t = COPY[locale];
    const prevEmail = (root.querySelector<HTMLInputElement>("#rl-email")?.value) ?? "";
    const prevPwd = (root.querySelector<HTMLInputElement>("#rl-password")?.value) ?? "";

    root.innerHTML = `
      <div class="rl-wrap">
        <div class="rl-top">
          <select class="rl-lang" aria-label="Language" id="rl-lang">
            <option value="zh-cn"${locale === "zh-cn" ? " selected" : ""}>简体中文</option>
            <option value="zh-tw"${locale === "zh-tw" ? " selected" : ""}>繁體中文</option>
            <option value="en"${locale === "en" ? " selected" : ""}>English</option>
          </select>
        </div>
        <main class="rl-card" role="main">
          <div class="rl-brand">
            <div class="rl-logo" aria-hidden="true">R</div>
            <strong style="font-size:18px;letter-spacing:-.2px">Raft</strong>
          </div>
          <h1 class="rl-h1">${t.title}</h1>
          <p class="rl-sub">${statusMsg || t.subtitle}</p>
          <div class="rl-err${errorMsg ? " show" : ""}" role="alert" id="rl-err"></div>
          <form id="rl-form" novalidate>
            <div class="rl-field">
              <label class="rl-label" for="rl-email">${t.emailLabel}</label>
              <input class="rl-input" id="rl-email" name="email" type="email" autocomplete="username" required placeholder="${t.emailPlaceholder}" />
            </div>
            <div class="rl-field">
              <label class="rl-label" for="rl-password">${t.passwordLabel}</label>
              <input class="rl-input" id="rl-password" name="password" type="password" autocomplete="current-password" required placeholder="${t.passwordPlaceholder}" />
            </div>
            <button class="rl-submit" id="rl-submit" type="submit"${busy ? " disabled" : ""}>${busy ? (statusMsg || t.submitting) : t.submit}</button>
          </form>
          <div class="rl-links">
            <button type="button" class="rl-link" id="rl-forgot">${t.forgot}</button>
            <button type="button" class="rl-link" id="rl-register">${t.register}</button>
          </div>
          <button type="button" class="rl-more" id="rl-more">${t.moreMethods}</button>
        </main>
      </div>
    `;

    const emailEl = root.querySelector<HTMLInputElement>("#rl-email")!;
    const pwdEl = root.querySelector<HTMLInputElement>("#rl-password")!;
    const errEl = root.querySelector<HTMLDivElement>("#rl-err")!;
    emailEl.value = prevEmail;
    pwdEl.value = prevPwd;
    errEl.textContent = errorMsg;

    root.querySelector<HTMLSelectElement>("#rl-lang")!.addEventListener("change", (ev) => {
      const next = (ev.target as HTMLSelectElement).value as LocaleKey;
      locale = next;
      document.documentElement.setAttribute("data-boot-locale", next);
      try {
        localStorage.setItem("slock.displayLanguage", next);
      } catch {
        // ignore storage errors
      }
      render();
    });

    root.querySelector("#rl-forgot")!.addEventListener("click", () => handoff("/forgot-password"));
    root.querySelector("#rl-register")!.addEventListener("click", () => handoff("/signup"));
    root.querySelector("#rl-more")!.addEventListener("click", () => handoff());

    root.querySelector<HTMLFormElement>("#rl-form")!.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (busy) return;
      const email = emailEl.value.trim();
      const password = pwdEl.value;
      if (!email || !password) {
        errorMsg = t.errEmpty;
        render();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errorMsg = t.errEmail;
        render();
        return;
      }
      busy = true;
      errorMsg = "";
      statusMsg = t.submitting;
      render();

      try {
        const res = await fetch(`${cfg.api}/auth/login`, {
          method: "POST",
          headers: {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "X-Raft-Client-Version": cfg.version,
          },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({})) as Record<string, unknown>;
        if (!res.ok) {
          busy = false;
          statusMsg = "";
          const serverMsg = typeof data.message === "string"
            ? data.message
            : typeof data.error === "string"
              ? data.error
              : "";
          errorMsg = serverMsg || t.errInvalid;
          render();
          return;
        }
        // Two-factor challenge: preserve challenge & email and hand off directly
        // to the native PendingSecondFactorSignInStep without re-entering password.
        if (data.secondFactorRequired === true) {
          statusMsg = t.entering;
          render();
          busy = false;
          handoff(undefined, { secondFactorBody: data, email });
          return;
        }
        if (typeof data.accessToken === "string" && typeof data.refreshToken === "string") {
          try {
            localStorage.setItem("slock_access_token", data.accessToken);
            localStorage.setItem("slock_refresh_token", data.refreshToken);
            localStorage.removeItem("slockdev.manualLogout");
          } catch {
            // ignore storage quota errors
          }
          statusMsg = t.entering;
          render();
          document.documentElement.classList.remove("boot-off");
          const styleNode = document.getElementById(STYLE_ID);
          if (styleNode) styleNode.remove();
          void bootFullApp();
          return;
        }
        // Unexpected success payload: fall back to full app.
        busy = false;
        handoff();
      } catch {
        busy = false;
        statusMsg = "";
        errorMsg = t.errNetwork;
        render();
      }
    });
  };

  render();
}
