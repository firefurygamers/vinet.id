import {
  Component,
  StrictMode,
  useEffect,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { UserDataProvider } from "./hooks/useUserData";
import { BRAND_LOGO_URL, BRAND_NAME } from "./constants/brand";

function removeFallback() {
  const fb = document.getElementById("boot-fallback");
  if (!fb) return;

  const bootStart = (window as Window & { __bootStart?: number }).__bootStart ?? Date.now();
  const elapsed = Date.now() - bootStart;
  const minVisible = 2500; // keep loader visible at least this long
  const wait = Math.max(0, minVisible - elapsed);

  setTimeout(() => {
    fb.style.transition = "opacity 0.45s ease";
    fb.style.opacity = "0";
    setTimeout(() => fb.remove(), 480);
  }, wait);
}

function FatalScreen() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-5 text-center">
      <div className="max-w-md rounded-[24px] border border-white/10 bg-white/[0.03] px-7 py-6 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
        <img
          src={BRAND_LOGO_URL}
          alt={BRAND_NAME}
          className="h-16 w-auto mx-auto mb-4 object-contain"
          style={{ filter: "drop-shadow(0 10px 26px rgba(249,115,22,.35))" }}
        />
        <h1 className="mb-2 text-[22px] font-black">{BRAND_NAME}</h1>
        <p className="mb-4 text-sm text-white/55">
          Terjadi kesalahan saat membuka aplikasi. Silakan refresh.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-xl bg-gradient-to-r from-red-600 to-orange-500 px-6 py-2.5 font-bold text-white"
        >
          Refresh
        </button>
      </div>
    </div>
  );
}

function renderFatalShell() {
  const root = document.getElementById("root");
  if (!root) return;

  removeFallback();
  root.innerHTML = `
    <div style="background:#0a0a0a;color:#fff;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui;padding:20px;text-align:center">
      <div style="padding:24px 28px;border:1px solid rgba(255,255,255,.06);border-radius:24px;background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.015));box-shadow:0 20px 60px rgba(0,0,0,.55)">
        <img src="${BRAND_LOGO_URL}" alt="${BRAND_NAME}" style="height:64px;width:auto;object-fit:contain;margin:0 auto 14px;filter:drop-shadow(0 10px 26px rgba(249,115,22,.35))" />
        <h1 style="font-size:22px;font-weight:900;margin-bottom:10px">${BRAND_NAME}</h1>
        <p style="color:rgba(255,255,255,0.55);margin-bottom:16px;font-size:14px">Terjadi kesalahan saat membuka aplikasi. Silakan refresh.</p>
        <button onclick="location.reload()" style="background:linear-gradient(to right,#dc2626,#f97316);color:#fff;border:none;padding:10px 24px;border-radius:12px;font-weight:700;cursor:pointer">Refresh</button>
      </div>
    </div>`;
}

function BootReady() {
  useEffect(() => {
    removeFallback();
  }, []);

  return null;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("VINET render error:", error, info);
    removeFallback();
  }

  render() {
    if (this.state.hasError) {
      return <FatalScreen />;
    }

    return (
      <>
        <BootReady />
        {this.props.children}
      </>
    );
  }
}

function mount() {
  const root = document.getElementById("root");
  if (!root) return;

  try {
    createRoot(root).render(
      <StrictMode>
        <UserDataProvider>
          <AppErrorBoundary>
            <App />
          </AppErrorBoundary>
        </UserDataProvider>
      </StrictMode>
    );
  } catch (err) {
    console.error("VINET render error:", err);
    renderFatalShell();
  }
}

// Wait for DOM to be ready before mounting
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
