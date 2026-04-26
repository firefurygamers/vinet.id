import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, Check, Search, X } from "lucide-react";

// Extend window for Google Translate global
declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: Record<string, unknown>,
          containerId: string
        ) => unknown;
      };
    };
  }
}

interface Language {
  code: string;
  name: string;
  native: string;
  flag: string;
}

const LANGUAGES: Language[] = [
  { code: "id", name: "Indonesian", native: "Indonesia", flag: "🇮🇩" },
  { code: "en", name: "English", native: "English", flag: "🇬🇧" },
  { code: "ja", name: "Japanese", native: "日本語", flag: "🇯🇵" },
  { code: "ko", name: "Korean", native: "한국어", flag: "🇰🇷" },
  { code: "zh-CN", name: "Chinese (Simplified)", native: "简体中文", flag: "🇨🇳" },
  { code: "zh-TW", name: "Chinese (Traditional)", native: "繁體中文", flag: "🇹🇼" },
  { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸" },
  { code: "fr", name: "French", native: "Français", flag: "🇫🇷" },
  { code: "de", name: "German", native: "Deutsch", flag: "🇩🇪" },
  { code: "it", name: "Italian", native: "Italiano", flag: "🇮🇹" },
  { code: "pt", name: "Portuguese", native: "Português", flag: "🇵🇹" },
  { code: "ru", name: "Russian", native: "Русский", flag: "🇷🇺" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "🇸🇦" },
  { code: "hi", name: "Hindi", native: "हिन्दी", flag: "🇮🇳" },
  { code: "th", name: "Thai", native: "ไทย", flag: "🇹🇭" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", flag: "🇻🇳" },
  { code: "tr", name: "Turkish", native: "Türkçe", flag: "🇹🇷" },
  { code: "nl", name: "Dutch", native: "Nederlands", flag: "🇳🇱" },
  { code: "pl", name: "Polish", native: "Polski", flag: "🇵🇱" },
  { code: "ms", name: "Malay", native: "Melayu", flag: "🇲🇾" },
  { code: "tl", name: "Filipino", native: "Filipino", flag: "🇵🇭" },
];

const COOKIE_NAME = "googtrans";

function getCookieLang(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + COOKIE_NAME + "=([^;]*)")
  );
  if (!match) return "en";
  // value format: "/en/id" => target = id
  const parts = decodeURIComponent(match[1]).split("/");
  return parts[2] || "en";
}

function setCookieLang(target: string) {
  const value = `/en/${target}`;
  const domain = window.location.hostname;
  // Set on multiple scopes so Google reads it correctly
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=31536000`;
  document.cookie = `${COOKIE_NAME}=${value}; path=/; domain=${domain}; max-age=31536000`;
  // also on root domain (e.g. .example.com)
  const rootDomain = domain.split(".").slice(-2).join(".");
  if (rootDomain && rootDomain !== domain) {
    document.cookie = `${COOKIE_NAME}=${value}; path=/; domain=.${rootDomain}; max-age=31536000`;
  }
}

function clearCookieLang() {
  const domain = window.location.hostname;
  const expires = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = `${COOKIE_NAME}=; path=/; ${expires}`;
  document.cookie = `${COOKIE_NAME}=; path=/; domain=${domain}; ${expires}`;
  const rootDomain = domain.split(".").slice(-2).join(".");
  if (rootDomain && rootDomain !== domain) {
    document.cookie = `${COOKIE_NAME}=; path=/; domain=.${rootDomain}; ${expires}`;
  }
}

let scriptInjected = false;

function injectGoogleTranslateScript() {
  if (scriptInjected) return;
  scriptInjected = true;

  // Define init callback BEFORE injecting script
  window.googleTranslateElementInit = () => {
    try {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: LANGUAGES.map((l) => l.code).join(","),
            autoDisplay: false,
            // 0 = SIMPLE layout
            layout: 0,
          },
          "google_translate_element"
        );
      }
    } catch {
      /* ignore */
    }
  };

  const script = document.createElement("script");
  script.src =
    "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.async = true;
  script.defer = true;
  script.onerror = () => {
    scriptInjected = false;
  };
  document.body.appendChild(script);
}

export default function LanguageSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState<string>("en");
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Load script on mount
  useEffect(() => {
    injectGoogleTranslateScript();
    // Sync state from cookie
    setCurrentLang(getCookieLang());

    // Poll for the widget to be ready
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const widget = document.querySelector(
        "#google_translate_element .goog-te-combo"
      );
      if (widget) {
        setReady(true);
        clearInterval(interval);
      } else if (attempts > 40) {
        // ~8 seconds. Stop polling but still allow cookie-based switch
        setReady(true);
        clearInterval(interval);
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const triggerTranslate = useCallback((target: string) => {
    if (target === "en") {
      // Restore original language: clear cookie + reload
      clearCookieLang();
      window.location.reload();
      return;
    }

    setCookieLang(target);

    // Try via the hidden combo box first (instant, no reload)
    const combo = document.querySelector<HTMLSelectElement>(
      "#google_translate_element .goog-te-combo"
    );
    if (combo) {
      combo.value = target;
      combo.dispatchEvent(new Event("change"));
      return;
    }

    // Fallback: reload so cookie takes effect
    window.location.reload();
  }, []);

  const handleSelect = (code: string) => {
    setCurrentLang(code);
    setOpen(false);
    setSearch("");
    triggerTranslate(code);
  };

  const current =
    LANGUAGES.find((l) => l.code === currentLang) || LANGUAGES[0];

  const filtered = LANGUAGES.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.native.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q)
    );
  });

  return (
    <div ref={wrapperRef} className="relative notranslate" translate="no">
      <button
        onClick={() => setOpen((v) => !v)}
        title="Pilih bahasa"
        className={`relative flex items-center gap-1.5 rounded-xl text-sm font-medium transition-colors ${
          compact ? "px-2 py-1.5" : "px-3 py-2"
        } ${
          open
            ? "bg-orange-500/15 text-orange-300 border border-orange-500/30"
            : "text-white/60 hover:text-white hover:bg-white/5 border border-transparent"
        }`}
      >
        <Globe className="w-3.5 h-3.5" />
        <span className="text-base leading-none">{current.flag}</span>
        {!compact && (
          <span className="hidden sm:inline text-xs uppercase font-bold tracking-wider">
            {current.code === "zh-CN" || current.code === "zh-TW"
              ? "ZH"
              : current.code.toUpperCase()}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute top-full right-0 mt-2 w-72 z-[60]"
          >
            <div className="relative overflow-hidden rounded-2xl bg-[#100808]/95 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/70">
              <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-red-600/15 blur-3xl pointer-events-none" />

              <div className="relative p-3">
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <div className="flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-orange-400" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                      Language
                    </span>
                  </div>
                  {!ready && (
                    <span className="text-[9px] text-white/30 italic">
                      memuat…
                    </span>
                  )}
                </div>

                {/* Search */}
                <div className="relative mb-2">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-white/40" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search language..."
                    className="w-full h-8 pl-8 pr-7 rounded-lg bg-white/5 border border-white/10 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/40"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Language list */}
                <div className="max-h-72 overflow-y-auto custom-scroll pr-1 space-y-0.5">
                  {filtered.length === 0 && (
                    <p className="text-center text-xs text-white/30 py-4">
                      Language not found
                    </p>
                  )}
                  {filtered.map((l) => {
                    const active = l.code === currentLang;
                    return (
                      <button
                        key={l.code}
                        onClick={() => handleSelect(l.code)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                          active
                            ? "bg-gradient-to-r from-red-600/40 to-orange-500/30 text-white border border-orange-400/30"
                            : "text-white/70 hover:bg-white/10 hover:text-white border border-transparent"
                        }`}
                      >
                        <span className="text-base leading-none w-5 text-center">
                          {l.flag}
                        </span>
                        <span className="flex-1 truncate">
                          <span className="font-semibold">{l.native}</span>
                          <span className="ml-1.5 text-[10px] text-white/40">
                            {l.name}
                          </span>
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Footer */}
                <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between px-1">
                  <span className="text-[9px] text-white/30">
                    Powered by Google Translate
                  </span>
                  {currentLang !== "en" && (
                    <button
                      onClick={() => handleSelect("en")}
                      className="text-[10px] text-orange-400 hover:text-orange-300 font-semibold"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
