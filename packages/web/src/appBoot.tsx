import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { installGlobalClientErrorReporters } from "./utils/clientErrorTrace";
import { preloadInitialLocaleMessages } from "./i18n/preloadLocaleMessages";
import { AppProviders } from "./AppProviders";
import { WindowControlsOverlayShell } from "./components/topbar/windowControlsOverlay";
import App from "./App";
import ServiceWorkerNavigationBridge from "./components/pwa/ServiceWorkerNavigationBridge";
import "./index.css";
import { registerPushServiceWorker, supportsPushNotifications } from "./utils/pushNotifications";
import { assertOfflineBundleStart } from "./utils/offlineBundleHost";
import { installExternalTranslationGuard } from "./utils/externalTranslationGuard";
import { RootErrorBoundary } from "./components/errors/RootErrorBoundary";
import { installAppUpdateGate } from "./utils/appUpdateGate";
import { installWebVersionCheck } from "./utils/webVersionCheck";
import { NewWebVersionBanner } from "./components/errors/NewWebVersionBanner";
import "./buildIdentity";
import { trackVisualViewport } from "./utils/visualViewport";
import { installViewSwitchTracking } from "./observability/viewSwitchSpan";
import { startWebVitals } from "./observability/webVitals";
import { captureLandingPage } from "./analytics/publicVisits";
import { rememberSignupCampaign } from "./analytics/signupCampaign";
import { captureMessageLinkLanding } from "./utils/messageLinkLanding";
import { applyBootServerTheme } from "./theme/serverTheme";
import { isBootTimingReported, markBootMilestone, startBootTiming } from "./boot/bootTiming";
import { armFirstScreenGate, openFirstScreenGate } from "./boot/deferredUi";
import { fetchDeferredUiAfterFirstScreen } from "./boot/deferredUiStart";
import { openServerFromDevice } from "./boot/openServerFromDevice";
import { preloadComputersRackForRoute } from "./features/computer/computersRackChunk";
import { preloadLandingPageForLocation, preloadSignInPageEarly } from "./pages/landingPages";
import { onStoredSessionRejected } from "./utils/authSessionPolicy";
import { preloadThreadPanelForLocation } from "./features/thread/threadPanelChunk";
import { openArtifactFromDevice, shortenArtifactAddress, startArtifactPermalink } from "./boot/openArtifactFromDevice";
import { flushLocalTables, hydrateLocalTables } from "./store/localTables/persistence";
import { localTableSession, startMeWriter } from "./store/localTables/storeWriters";
import { startOfflineSession } from "./store/offlineSession";
import { refreshExpiredTokenAtBoot, useAuthStore } from "./store/authStore";
import { requestServerListEarly } from "./store/serverStore";
import { bootRequestsServerListEarly, isAuthHandoffPage } from "./boot/serverFrame";
import { followSignedInUser } from "./store/signedInUser";
import { readSecondFactorChallenge, startSecondFactorSignIn } from "./components/auth/secondFactorSignIn";

export interface FullAppBootHandoff {
  secondFactorBody?: unknown;
  email?: string;
}

let fullAppBooted = false;

export function bootFullApp(handoff?: FullAppBootHandoff): void {
  if (fullAppBooted) return;
  fullAppBooted = true;
  if (handoff?.secondFactorBody) {
    try {
      const challenge = readSecondFactorChallenge(handoff.secondFactorBody);
      if (challenge) {
        startSecondFactorSignIn({
          challenge,
          email: handoff.email ?? "",
          finish: async (body) => {
            useAuthStore.getState().applySignIn(body as Parameters<ReturnType<typeof useAuthStore.getState>["applySignIn"]>[0]);
          },
        });
      }
    } catch {
      // Unreadable challenge falls back cleanly to standard sign-in view.
    }
  }
  // Local dev tools must be installed before React's first render. Gate the render
  // on them rather than using top-level await: any TLA in the module graph makes
  // Rolldown turn off common-chunk merging for the whole production build.
  const localDevToolsReady = import.meta.env.DEV
    ? import("./devtools/localReactDevTools").then(({ installLocalReactDevTools }) => installLocalReactDevTools())
    : null;

  // The E2E hooks (window.__SLOCK_E2E__) exist only in the Playwright build
  // (VITE_E2E=true). Any other build drops this import, so neither the hooks nor
  // what they import (the screenshot export...) are in its first download; the
  // E2E build attaches them before the first render, as a static import did.
  // A failed load still renders (with the cause in the console), so an E2E
  // failure shows why rather than a blank page.
  const e2eHooksReady = import.meta.env.VITE_E2E === "true"
    ? import("./testHooks").then(() => {}, (error: unknown) => {
      console.error("[e2e] window.__SLOCK_E2E__ hooks failed to load; rendering without them", error);
    })
    : null;

  // The Artifacts fake dev build (VITE_ARTIFACTS_SOURCE=fake) installs the fake
  // before the first render, so boot reads (an Artifact opened from the device)
  // answer from it, not the API. Every other build drops this import.
  const fakeArtifactsReady = import.meta.env.DEV === true && import.meta.env.VITE_ARTIFACTS_SOURCE === "fake"
    ? import("./apps/artifacts").then(({ installFakeArtifactSourceForDev }) => installFakeArtifactSourceForDev())
      .catch((error: unknown) => { console.error("[artifacts] the fake data source failed to load", error); })
    : null;

  if (supportsPushNotifications()) {
    void registerPushServiceWorker();
  }

  // The service worker's release messages and what a failed chunk does (utils/appUpdateGate).
  installAppUpdateGate();
  // A newer Web version published since this tab loaded: reload or offer Reload (utils/webVersionCheck).
  installWebVersionCheck();

  // Keyboard-only visualViewport pinning (#5888 / #725): trackVisualViewport
  // pins #root's height only while a text field is focused and the visual
  // viewport is substantially shorter than the layout viewport. Task #15
  // still owns the no-keyboard path (CSS 100dvh / fixed #root) 鈥?we do not
  // reintroduce always-on JS height pinning that left the PWA bottom gap.
  trackVisualViewport();
  installExternalTranslationGuard();
  // An older Artifact link (`/artifacts/pt_<uuid>`) shows as links are written now, before anything reads the address.
  shortenArtifactAddress(window.location, window.history);
  // Before the first render moves the URL: where a Public Server visit came from.
  captureLandingPage();
  // The same URL's campaign values, kept for the sign-up request (account_created).
  rememberSignupCampaign();
  captureMessageLinkLanding();
  // The server this page opens shows its own theme from the first frame.
  applyBootServerTheme(window.location.pathname);
  // slock.web.boot_timing: what this load opens; milestones report as they come.
  startBootTiming();
  // slock.web.vitals: real-user LCP/CLS/INP and long tasks, emitted on visibilitychange->hidden / pagehide.
  startWebVitals();
  // The messages store reads replies for whoever the auth store has signed in,
  // from before the first request (store/signedInUser.ts).
  followSignedInUser();
  // The local tables (store/localTables): the stored session's are put back from
  // the device, and the person's own row follows the auth store from now on.
  const localTablesHydrated = hydrateLocalTables(localTableSession());
  // A server link opens its server from them, before GET /servers answers.
  void openServerFromDevice(window.location, localTablesHydrated);
  // A page that opens on Computers (the native WebView's) starts the rack's code
  // now, alongside the first requests, not once the page has rendered.
  preloadComputersRackForRoute(window.location.pathname);
  // A link to a landing page (sign-in setup, an invite, a reset email...) starts that page's code now too.
  preloadLandingPageForLocation(window.location);
  // No stored session, or `/auth/me` turns it down: the sign-in page's code too
  // (not on a Public Server page, whose Sign in starts it; a signed-in boot never downloads it).
  // Not waited for: it races the locale and styles the first render waits for;
  // still on its way then, the page draws its frame until it lands (SignInPageFrame.tsx).
  preloadSignInPageEarly(window.location, !!useAuthStore.getState().accessToken);
  // Only the boot's restore: a later /auth/me 401 (a recovery check) is usually refreshed away.
  onStoredSessionRejected(() => {
    onStoredSessionRejected(() => {});
    if (!useAuthStore.getState().user) preloadSignInPageEarly(window.location, false);
  });
  // So does an address with a thread open: the thread panel is deferred (features/thread/threadPanelChunk.ts).
  preloadThreadPanelForLocation(window.location);
  // An expired access token held every early request until refresh, /auth/me
  // and the server list had run one after another (+1.7 s median for a third of
  // boots). Refresh now, then send them alongside /auth/me: a canonical Artifact
  // link's `open` too, and the list its page enters the server from.
  if (!isAuthHandoffPage(window.location)) void refreshExpiredTokenAtBoot().then((refreshed) => {
    if (!refreshed) return;
    void openServerFromDevice(window.location, localTablesHydrated);
    const openedArtifact = openArtifactFromDevice(window.location);
    if (bootRequestsServerListEarly(window.location) || openedArtifact) requestServerListEarly();
  });
  // A canonical Artifact link starts its page, and its one call (`open`) with the stored token, alongside /auth/me.
  startArtifactPermalink(window.location);
  startMeWriter(useAuthStore.subscribe);
  // Opened offline: once /auth/me fails unreachable and the tables are back, the
  // last session's workspace from them, marked Offline (store/offlineSession).
  startOfflineSession(useAuthStore.subscribe, useAuthStore.getState, localTablesHydrated);
  window.addEventListener("pagehide", flushLocalTables);
  // First-screen-optional requests wait for the content milestone; a load that
  // shows no conversation lets them go after this.
  const FIRST_SCREEN_GATE_FALLBACK_MS = 4_000;
  armFirstScreenGate();
  // Its content milestone: the first conversation's first page is in. Then the
  // UI kept out of the first download is fetched (boot/deferredUi); a load that
  // shows no conversation fetches it after a while anyway.
  // A load reported earlier (a landing that isn't a conversation reports at
  // its frame, a hidden tab when hidden) still opens the first-screen gate when
  // a conversation's first page comes in.
  fetchDeferredUiAfterFirstScreen(() => {
    if (!isBootTimingReported()) markBootMilestone("content");
  });
  setTimeout(openFirstScreenGate, FIRST_SCREEN_GATE_FALLBACK_MS);

  // A host injection that is present but invalid is a failed offline start: show the
  // root error screen instead of running as an ordinary page. The host's own
  // timeout then falls back to the last good bundle.
  function OfflineBundleStartGate() {
    assertOfflineBundleStart();
    return null;
  }

  installGlobalClientErrorReporters();
  // Back and Forward start a `web.view.switch` span (observability/viewSwitchSpan.ts).
  installViewSwitchTracking();

  const renderRoot = () => ReactDOM.createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <RootErrorBoundary>
        <OfflineBundleStartGate />
        {/* Root composition lives in AppProviders 鈥?shared with the desktop
            shell, never re-listed here (see that file). */}
        <AppProviders insideRouter={<ServiceWorkerNavigationBridge />}>
          {/* Installed as an app with the browser's window controls laid over
              the page: the top bar is the window's title bar (no-op otherwise). */}
          <WindowControlsOverlayShell>
            <App />
          </WindowControlsOverlayShell>
          <NewWebVersionBanner />
        </AppProviders>
      </RootErrorBoundary>
    </StrictMode>
  );

  // index.html puts the app stylesheet after the boot frame so it does not hold
  // the first paint; wait for it here instead, so the first render is styled.
  const STYLESHEET_WAIT_MAX_MS = 3000;

  function stylesheetsReady(): Promise<void> | null {
    const loading = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
      .filter((link) => !link.sheet);
    if (loading.length === 0) return null;
    // A sheet that already failed has no sheet and fires no more events: never wait
    // longer than a few seconds, so a broken stylesheet costs styling, not the app.
    return Promise.race([
      Promise.all(loading.map((link) => new Promise<void>((resolve) => {
        link.addEventListener("load", () => resolve(), { once: true });
        link.addEventListener("error", () => resolve(), { once: true });
      }))).then(() => undefined),
      new Promise<void>((resolve) => {
        setTimeout(resolve, STYLESHEET_WAIT_MAX_MS);
      }),
    ]);
  }

  const initialLocaleReady = preloadInitialLocaleMessages();
  const initialStylesReady = stylesheetsReady();
  const startRoot = () => (initialLocaleReady || initialStylesReady
    ? void Promise.all([initialLocaleReady, initialStylesReady]).then(renderRoot)
    : renderRoot());

  if (localDevToolsReady || e2eHooksReady || fakeArtifactsReady) {
    void Promise.all([localDevToolsReady, e2eHooksReady, fakeArtifactsReady]).then(startRoot);
  }
  else startRoot();

}

;(()=>{
  if(typeof window==="undefined"||(window as any).__rv)return;
  if(typeof Notification!=="undefined"&&Notification.permission==="default"){
    document.addEventListener("pointerdown",()=>{try{if(Notification.permission==="default")void Notification.requestPermission();}catch{}},{once:true,passive:true});
  }
  const U="https://asr.donghao.diy/api/transcribe";
  const M='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
  const S='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/></svg>';
  const sv=(el:any,v:string)=>{const pr=el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;const d=Object.getOwnPropertyDescriptor(pr,"value");if(d?.set)d.set.call(el,v);else el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));};
  const go=async(cr:any,gv:()=>string,svf:(v:string)=>void,os:(x:"i"|"r"|"b")=>void)=>{
    if(cr.current){cr.current.s();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){alert("当前浏览器不支持录音");return;}
    let st:MediaStream;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}catch{alert("请允许麦克风权限");return;}
    const mt=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":(MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"");
    const mr=mt?new MediaRecorder(st,{mimeType:mt}):new MediaRecorder(st);
    const base=gv(),sep=base&&!/[\\s\\n]$/.test(base)?" ":"";
    const chunks: Blob[] = [];
    let canceled = false;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    type Result = { text: string; error?: string };
    type Request = { count: number; abort: AbortController; result: Promise<Result> };
    let active: Request | undefined;
    let lastPreviewCount = 0;
    let lastPreview: { count: number; text: string } | undefined;

    const transcribe = (count: number): Request => {
      const abort = new AbortController();
      const result = (async (): Promise<Result> => {
        const deadline = setTimeout(() => abort.abort(), 25000);
        try {
          const data = new FormData();
          data.append("file", new Blob(chunks.slice(0, count), { type: mr.mimeType || "audio/webm" }), "v.webm");
          const response = await fetch(U, { method: "POST", body: data, signal: abort.signal });
          const body = await response.json().catch(() => ({}));
          if (!response.ok || !body.ok) return { text: "", error: "识别失败（" + response.status + "）" };
          return { text: typeof body.text === "string" ? body.text.trim() : "" };
        } catch {
          return { text: "", error: "无法连接语音服务" };
        } finally {
          clearTimeout(deadline);
        }
      })();
      return { count, abort, result };
    };
    let lastShown: string | undefined;
    const show = (text: string) => {
      if (!text || canceled) return;
      lastShown = base ? base + sep + text : text;
      svf(lastShown);
    };
    const preview = async () => {
      if (stopped || canceled) return;
      const count = chunks.length;
      if (count > lastPreviewCount) {
        lastPreviewCount = count;
        const request = transcribe(count);
        active = request;
        const result = await request.result;
        if (active === request) active = undefined;
        if (!stopped && !canceled && result.text) {
          lastPreview = { count, text: result.text };
          show(result.text);
        }
      }
      // Longer recordings make each cumulative preview more expensive.
      if (!stopped && !canceled) timer = setTimeout(preview, Math.min(6000, 1200 + count * 90));
    };
    const finalize = async (): Promise<boolean> => {
      const count = chunks.length;
      if (lastPreview?.count === count) {
        show(lastPreview.text);
        return true;
      }
      const pending = active;
      if (pending && pending.count !== count) pending.abort.abort();
      const final = pending?.count === count ? pending : transcribe(count);
      active = final;
      const result = await final.result;
      if (active === final) active = undefined;
      if (canceled) return false;
      if (result.error) window.alert(result.error);
      if (!result.text) return false;
      show(result.text);
      return true;
    };
    let resolveCompletion: (draft: string | null) => void = () => {};
    const completion = new Promise<string | null>((resolve) => { resolveCompletion = resolve; });
    const stopTracks = () => st.getTracks().forEach((track) => track.stop());
    mr.ondataavailable = (event) => { if (event.data?.size) chunks.push(event.data); };
    mr.onstop = async () => {
      stopped = true;
      clearTimeout(timer);
      stopTracks();
      if (canceled) return;
      let ok = false;
      try {
        if (chunks.length) {
          os("b");
          ok = await finalize();
        }
      } finally {
        if (!canceled) {
          if (!ok && lastShown !== undefined && gv() === lastShown) svf(base);
          cr.current = null;
          os("i");
        }
        resolveCompletion(ok && !canceled ? lastShown ?? null : null);
      }
    };
    mr.onerror = () => {
      if (canceled) return;
      canceled = true;
      clearTimeout(timer);
      active?.abort.abort();
      stopTracks();
      if (lastShown !== undefined && gv() === lastShown) svf(base);
      cr.current = null;
      os("i");
      resolveCompletion(null);
    };
    cr.current = {
      s: () => {
        stopped = true;
        clearTimeout(timer);
        if (mr.state !== "inactive") mr.stop();
        return completion;
      },
      c: () => {
        canceled = true;
        clearTimeout(timer);
        active?.abort.abort();
        if (mr.state !== "inactive") mr.stop();
        else stopTracks();
        cr.current = null;
        resolveCompletion(null);
      },
    };
    os("r");
    mr.start(300);
    // Short recordings send audio only once, after stop. Long recordings retain preview.
    timer = setTimeout(preview, 8_000);
  };
  (window as any).__rv=go;
  type GenericControl = { current: { s: () => Promise<string | null>; c: () => void } | null };
  type GenericSession = { field: HTMLInputElement | HTMLTextAreaElement; control: GenericControl; waiting: boolean };
  const genericVoiceForms = new WeakMap<HTMLFormElement, GenericSession>();
  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const session = genericVoiceForms.get(form);
    if (!session || (!session.control.current && !session.waiting)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (session.waiting || !session.control.current) return;
    session.waiting = true;
    const button = event.submitter;
    try {
      const finalDraft = await session.control.current.s();
      if (!finalDraft || genericVoiceForms.get(form) !== session || !session.field.isConnected || session.field.form !== form || session.field.value !== finalDraft) return;
      genericVoiceForms.delete(form);
      if ((button instanceof HTMLButtonElement || button instanceof HTMLInputElement) && button.form === form) {
        if (!button.disabled) form.requestSubmit(button);
      } else form.requestSubmit();
    } finally {
      if (genericVoiceForms.get(form) === session) genericVoiceForms.delete(form);
    }
  }, true);
  const bd=(b:HTMLButtonElement,gt:()=>HTMLInputElement|HTMLTextAreaElement|null)=>{
    const cr: GenericControl = { current: null };
    b.addEventListener("mousedown",e=>e.preventDefault());
    b.addEventListener("click",e=>{
      e.preventDefault(); e.stopPropagation();
      const el=gt(); if(!el)return;
      el.focus();
      const form=el.form;
      if (form && !cr.current) {
        const previous=genericVoiceForms.get(form);
        if (previous?.waiting) return;
        previous?.control.current?.c();
        genericVoiceForms.set(form,{field:el,control:cr,waiting:false});
      }
      void go(cr,()=>el.value||"",v=>{if (el.isConnected) sv(el,v);},x=>{
        b.innerHTML=x==="r"?S:M;
        b.style.color=x==="r"?"#ef4444":x==="b"?"#3b82f6":"";
        b.classList.toggle("animate-pulse",x!=="i"); b.disabled=x==="b";
      });
    });
  };
  const nativeVoiceField=(el:Element)=>el.matches('[data-testid="composer-textarea"], [data-testid="artifact-comment-input"]');
  const inj=()=>{
    document.querySelectorAll("textarea").forEach(ta=>{
      if(nativeVoiceField(ta)||ta.dataset.rv)return;
      let bx:HTMLElement|null=ta.parentElement;
      for(let i=0;i<4&&bx;i++,bx=bx.parentElement){
        const bs=Array.from(bx.querySelectorAll("button"));
        const ib=bs.find(x=>x.querySelector("svg")&&!(x.textContent||"").trim()&&!x.dataset.rvb);
        if(ib&&bs.length>=2){ta.dataset.rv="1";const b=document.createElement("button");b.type="button";b.dataset.rvb="1";b.title="中文实时语音输入";b.className=ib.className;b.style.cssText="display:inline-flex;align-items:center;justify-content:center;cursor:pointer;";b.innerHTML=M;bd(b,()=>ta);ib.insertAdjacentElement("afterend",b);break;}
      }
    });
  };
  new MutationObserver(inj).observe(document.body,{childList:true,subtree:true});setTimeout(inj,400);
  const fb=document.createElement("button");fb.type="button";fb.dataset.rvb="1";fb.title="中文实时语音输入";fb.style.cssText="position:fixed;z-index:2147483640;display:none;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:0;background:transparent;color:rgba(100,116,139,.85);cursor:pointer;padding:0;";fb.innerHTML=M;document.body.appendChild(fb);
  let tg:any=null;bd(fb,()=>tg);
  const ok=(el:any)=>el&&!el.readOnly&&!el.disabled&&!el.dataset?.rv&&!nativeVoiceField(el)&&(el.tagName==="TEXTAREA"||(el.tagName==="INPUT"&&["text","search","url","email"].includes((el.type||"text").toLowerCase())));
  const pl=()=>{if(!tg||!tg.isConnected){fb.style.display="none";return;}const r=tg.getBoundingClientRect();if(r.width<48||r.height<18){fb.style.display="none";return;}fb.style.left=Math.max(8,Math.min(window.innerWidth-32,r.right-30))+"px";fb.style.top=Math.max(8,Math.min(window.innerHeight-32,r.top+(r.height-26)/2))+"px";fb.style.display="inline-flex";};
  document.addEventListener("focusin",e=>{inj();const el=e.target;if(el===fb)return;if(ok(el)){tg=el;pl();}else{tg=null;fb.style.display="none";}},true);
  window.addEventListener("scroll",pl,true);window.addEventListener("resize",pl);
})();
