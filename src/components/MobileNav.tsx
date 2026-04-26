/**
 * Ultra-lightweight mobile navbar.
 * No framer-motion, no spring animations — pure CSS only.
 */
import { useState, useRef, useEffect } from "react";
import {
  Search, X, Menu, Heart, Bookmark,
  History, MonitorPlay, Check,
  TrendingUp, Sparkles, Film, Tv,
} from "lucide-react";
import { allGenres } from "../data/movies";
import { BRAND_LOGO_URL, BRAND_NAME } from "../constants/brand";
import { useUserData } from "../hooks/useUserData";
import LanguageSwitcher from "./LanguageSwitcher";

interface Props {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
  selectedGenre: string;
  setSelectedGenre: (g: string) => void;
}

export default function MobileNav({
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  selectedGenre,
  setSelectedGenre,
}: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { favorites, myList, history, user, openAuth, signOut } = useUserData();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
  };

  const navTabs = [
    { id: "home", label: "Home", icon: MonitorPlay, badge: 0 },
    { id: "movie", label: "Movie", icon: Film, badge: 0 },
    { id: "tv", label: "TV", icon: Tv, badge: 0 },
    { id: "terbaru", label: "Latest", icon: Sparkles, badge: 0 },
    { id: "populer", label: "Popular", icon: TrendingUp, badge: 0 },
  ];
  const libraryTabs = [
    { id: "mylist", label: "My List", icon: Bookmark, badge: myList.length },
    { id: "favorites", label: "Favorites", icon: Heart, badge: favorites.length },
    { id: "history", label: "History", icon: History, badge: history.length },
  ];

  const isGenreActive = selectedGenre !== "All";

  return (
    <>
      {/* Main bar */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-colors duration-300"
        style={{
          background: scrolled
            ? "rgba(10,5,5,0.92)"
            : "linear-gradient(to bottom, rgba(10,10,10,0.8), transparent)",
          backdropFilter: scrolled ? "blur(12px)" : "none",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ height: 52, padding: "0 16px" }}
        >
          {/* Logo (image already contains text) */}
          <img
            src={BRAND_LOGO_URL}
            alt={BRAND_NAME}
            className="h-7 w-auto object-contain drop-shadow-[0_4px_14px_rgba(249,115,22,0.35)]"
            draggable={false}
          />

          {/* Right icons */}
          <div className="flex items-center gap-1">
            <button
              onClick={openSearch}
              className="w-9 h-9 flex items-center justify-center rounded-full text-white/70 hover:text-white"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => { setMenuOpen((v) => !v); setSearchOpen(false); }}
              className="w-9 h-9 flex items-center justify-center rounded-full text-white/70 hover:text-white"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Search bar */}
        {searchOpen && (
          <div
            className="px-4 pb-3 flex items-center gap-2"
            style={{ background: "rgba(10,5,5,0.98)" }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movie, genre, year..."
                className="w-full h-10 pl-9 pr-9 rounded-xl text-sm text-white placeholder:text-white/35 focus:outline-none"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-white/40"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={closeSearch}
              className="text-sm text-red-400 font-semibold shrink-0"
            >
              Batal
            </button>
          </div>
        )}

        {/* Mobile menu */}
        {menuOpen && (
          <div
            className="pb-4 px-4 space-y-4"
            style={{
              background: "rgba(7,4,4,0.97)",
              backdropFilter: "blur(16px)",
            }}
          >
            {/* Nav tabs */}
            <div className="grid grid-cols-3 gap-2">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id); setMenuOpen(false); }}
                    className="relative flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-semibold transition-colors"
                    style={{
                      background: isActive
                        ? "rgba(220,38,38,0.15)"
                        : "rgba(255,255,255,0.04)",
                      border: isActive
                        ? "1px solid rgba(239,68,68,0.3)"
                        : "1px solid rgba(255,255,255,0.06)",
                      color: isActive ? "#fca5a5" : "rgba(255,255,255,0.6)",
                    }}
                  >
                    <tab.icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                    {tab.badge > 0 && (
                      <span className="absolute top-1.5 right-2 min-w-[15px] h-[15px] rounded-full text-[9px] font-bold flex items-center justify-center bg-red-600 text-white px-1">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Genre section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Genre</span>
                {isGenreActive && (
                  <button
                    onClick={() => setSelectedGenre("All")}
                    className="text-[10px] text-orange-400 font-semibold flex items-center gap-1"
                  >
                    <X className="w-2.5 h-2.5" />reset
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {allGenres.map((g) => {
                  const active = selectedGenre === g;
                  return (
                    <button
                      key={g}
                      onClick={() => { setSelectedGenre(g); setMenuOpen(false); }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1"
                      style={{
                        background: active
                          ? "linear-gradient(to right, #dc2626, #f97316)"
                          : "rgba(255,255,255,0.06)",
                        border: active ? "none" : "1px solid rgba(255,255,255,0.08)",
                        color: active ? "#fff" : "rgba(255,255,255,0.6)",
                      }}
                    >
                      {active && <Check className="w-2.5 h-2.5" />}
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account / Library section */}
            <div className="pt-3 border-t space-y-2" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Account</span>
                <button
                  onClick={user ? signOut : openAuth}
                  className="text-[10px] text-orange-400 font-semibold px-2 py-1 rounded-lg bg-orange-500/10 border border-orange-500/20"
                >
                  {user ? "Sign out" : "Google login"}
                </button>
              </div>
              {user && (
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-white/5 border border-white/10">
                  {user.picture && <img src={user.picture} alt={user.name} className="w-7 h-7 rounded-full" />}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{user.name}</p>
                    <p className="text-[10px] text-white/35 truncate">{user.email || user.provider}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {libraryTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => { setActiveTab(tab.id); setMenuOpen(false); }}
                      className="relative flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-semibold transition-colors"
                      style={{
                        background: isActive ? "rgba(220,38,38,0.15)" : "rgba(255,255,255,0.04)",
                        border: isActive ? "1px solid rgba(239,68,68,0.3)" : "1px solid rgba(255,255,255,0.06)",
                        color: isActive ? "#fca5a5" : "rgba(255,255,255,0.6)",
                      }}
                    >
                      <tab.icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                      {tab.badge > 0 && (
                        <span className="absolute top-1.5 right-2 min-w-[15px] h-[15px] rounded-full text-[9px] font-bold flex items-center justify-center bg-red-600 text-white px-1">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Language</span>
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
