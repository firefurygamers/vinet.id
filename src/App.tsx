import { useState, useMemo, useEffect, useRef, useCallback, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Play,
  Star,
  Clock,
  Calendar,
  Film,
  TrendingUp,
  Sparkles,
  MonitorPlay,
  Menu,
  Filter,
  Heart,
  Share2,
  Tv,
  Film as FilmIcon,
  Info,
  Command,
  CornerDownLeft,
  Hash,
  Flame,
  History,
  ArrowUp,
  ArrowDown,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Plus,
  Check,
  Layers,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  User,
  LogIn,
} from "lucide-react";
import { movies, allGenres, type Movie } from "./data/movies";
import { useUserData } from "./hooks/useUserData";
import { useIsMobile } from "./hooks/useIsMobile";
import { BRAND_LOGO_URL, BRAND_NAME, FALLBACK_POSTER_URL } from "./constants/brand";
import ToastStack from "./components/ToastStack";
import ShareDialog from "./components/ShareDialog";
import CollectionEmpty from "./components/CollectionEmpty";
import LanguageSwitcher from "./components/LanguageSwitcher";
import MobileNav from "./components/MobileNav";
import MobileHero from "./components/MobileHero";
import MobileMovieCard from "./components/MobileMovieCard";
import StreamingPage from "./components/StreamingPage";
import AuthModal from "./components/AuthModal";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import {
  adminRoute,
  homeRoute,
  loginRoute,
  navigateToRoute,
  readRouteFromLocation,
  streamRoute,
  type AppRoute,
} from "./utils/routes";

// Format watched time as relative (e.g. "2 jam lalu")
function formatRelativeTime(timestamp: number) {
  const diff = Date.now() - timestamp;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "baru saja";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} hari lalu`;
  const week = Math.floor(day / 7);
  if (week < 4) return `${week} minggu lalu`;
  const month = Math.floor(day / 30);
  if (month < 12) return `${month} bulan lalu`;
  const year = Math.floor(day / 365);
  return `${year} tahun lalu`;
}

function slugifyTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function movieFromRoute(route: AppRoute) {
  if (route.name !== "stream" || !route.slug) return null;
  const slug = route.slug;
  const idMatch = slug.match(/^(\d+)-/);
  if (idMatch) {
    const byId = movies.find((m) => m.id === Number(idMatch[1]));
    if (byId) return byId;
  }

  return movies.find((m) => slugifyTitle(m.title) === slug) || null;
}

function LazyRender({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "280px 180px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className="min-h-[120px]">
      {visible ? children : <div className="aspect-[2/3] rounded-lg bg-white/[0.035]" />}
    </div>
  );
}

// Highlight matched substring
function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark
            key={i}
            className="bg-orange-500/30 text-orange-300 rounded px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

interface Suggestion {
  type: "movie" | "genre" | "year" | "recent" | "trending";
  movie?: Movie;
  label: string;
  meta?: string;
}

function SearchBox({
  searchQuery,
  setSearchQuery,
  onSelectMovie,
  recentSearches,
  addRecentSearch,
  isExpanded,
  setIsExpanded,
  allowCollapse = true,
}: {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSelectMovie: (m: Movie) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  isExpanded: boolean;
  setIsExpanded: (v: boolean) => void;
  allowCollapse?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Build suggestions
  const suggestions = useMemo<Suggestion[]>(() => {
    const q = searchQuery.trim().toLowerCase();

    if (!q) {
      // Empty: show recent + trending
      const items: Suggestion[] = [];
      recentSearches.slice(0, 4).forEach((r) =>
        items.push({ type: "recent", label: r })
      );
      movies
        .filter((m) => m.isTrending)
        .slice(0, 5)
        .forEach((m) =>
          items.push({
            type: "trending",
            movie: m,
            label: m.title,
            meta: `${m.year} · ⭐ ${m.rating}`,
          })
        );
      return items;
    }

    const items: Suggestion[] = [];

    // Movie matches (title)
    movies.forEach((m) => {
      if (
        m.title.toLowerCase().includes(q) ||
        m.originalTitle?.toLowerCase().includes(q)
      ) {
        items.push({
          type: "movie",
          movie: m,
          label: m.title,
          meta: `${m.year} · ${m.duration} · ⭐ ${m.rating}`,
        });
      }
    });

    // Genre matches
    allGenres.forEach((g) => {
      if (g !== "All" && g.toLowerCase().includes(q)) {
        const count = movies.filter((m) => m.genres.includes(g)).length;
        items.push({
          type: "genre",
          label: g,
          meta: `${count} judul`,
        });
      }
    });

    // Year matches
    const years = Array.from(new Set(movies.map((m) => m.year)));
    years.forEach((y) => {
      if (y.toString().includes(q)) {
        const count = movies.filter((m) => m.year === y).length;
        items.push({
          type: "year",
          label: y.toString(),
          meta: `${count} judul`,
        });
      }
    });

    return items.slice(0, 8);
  }, [searchQuery, recentSearches]);

  // Reset active index when suggestions change
  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsExpanded(true);
        // Use a slight delay to ensure input is rendered if it was collapsed
        const timer = setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
            setOpen(true);
          }
        }, 150);
        return () => clearTimeout(timer);
      }
      if (e.key === "Escape") {
        if (open) {
          setOpen(false);
        } else if (isExpanded && allowCollapse) {
          setIsExpanded(false);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, isExpanded, allowCollapse, setIsExpanded]);

  const handleSelect = useCallback(
    (s: Suggestion) => {
      if (s.type === "movie" || s.type === "trending") {
        if (s.movie) {
          addRecentSearch(s.movie.title);
          onSelectMovie(s.movie);
          setSearchQuery("");
          setOpen(false);
        }
      } else if (s.type === "recent") {
        setSearchQuery(s.label);
      } else {
        // genre / year -> apply to search
        setSearchQuery(s.label);
        addRecentSearch(s.label);
        setOpen(false);
      }
    },
    [addRecentSearch, onSelectMovie, setSearchQuery]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions[activeIndex]) {
        handleSelect(suggestions[activeIndex]);
      } else if (searchQuery.trim()) {
        addRecentSearch(searchQuery.trim());
        setOpen(false);
      }
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full flex justify-end">
      {/* Jika tidak expanded, tampilkan tombol search biasa */}
      {!isExpanded ? (
        <button
          onClick={() => {
            setIsExpanded(true);
            setTimeout(() => {
              inputRef.current?.focus();
              setOpen(true);
            }, 100);
          }}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          <Search className="w-5 h-5" />
        </button>
      ) : (
        <div
          className={`w-full relative group transition-all duration-300 ${
            open ? "scale-[1.01]" : ""
          }`}
        >
          {/* Glow effect when focused */}
          <div
            className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-red-600 via-orange-500 to-red-600 opacity-0 blur-md transition-opacity duration-500 ${
              open ? "opacity-40" : "group-hover:opacity-20"
            }`}
          />

          <div
            className={`relative flex items-center h-10 sm:h-11 rounded-2xl border transition-all ${
              open
                ? "bg-[#1a1010] border-red-500/40 shadow-lg shadow-red-900/30"
                : "bg-white/5 border-white/10 hover:border-white/20"
            }`}
          >
            <Search
              className={`absolute left-3.5 w-4 h-4 transition-colors ${
                open ? "text-red-400" : "text-white/40"
              }`}
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder="Search title, genre, year..."
              className="w-full h-full pl-10 pr-24 bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none rounded-2xl"
            />
            <div className="absolute right-2 flex items-center gap-1.5">
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    if (inputRef.current) inputRef.current.focus();
                  }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {/* Tombol Close saat Expanded (X) jika kosong */}
              {!searchQuery && allowCollapse && (
                <button
                  onClick={() => {
                    setOpen(false);
                    setIsExpanded(false);
                  }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <kbd className="hidden sm:flex items-center gap-1 px-1.5 h-6 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-white/40 mr-1">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </div>
          </div>
        </div>
      )}

      {/* Suggestions Dropdown */}
      <AnimatePresence>
        {open && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 z-50"
          >
            <div className="relative overflow-hidden rounded-2xl bg-[#0f0808]/98 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/70">
              {/* Decorative gradient corner */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Header strip */}
              {!searchQuery.trim() && (
                <div className="relative px-4 py-2 border-b border-white/5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                    {recentSearches.length > 0
                      ? "Terakhir dicari & Trending"
                      : "Sedang Trending"}
                  </span>
                  <Flame className="w-3 h-3 text-orange-500" />
                </div>
              )}
              {searchQuery.trim() && (
                <div className="relative px-4 py-2 border-b border-white/5 flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                    {suggestions.length} hasil untuk
                  </span>
                  <span className="text-[10px] text-orange-400 font-mono truncate">
                    "{searchQuery}"
                  </span>
                </div>
              )}

              {/* Suggestions list */}
              <div className="relative max-h-[60vh] overflow-y-auto custom-scroll py-1">
                {suggestions.map((s, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={`${s.type}-${s.label}-${idx}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(s)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-all relative ${
                        isActive ? "bg-white/5" : ""
                      }`}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <motion.div
                          layoutId="activeBar"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-7 bg-gradient-to-b from-red-500 to-orange-500 rounded-r-full"
                        />
                      )}

                      {/* Thumbnail / Icon */}
                      {s.movie ? (
                        <div className="w-10 h-14 shrink-0 rounded-md overflow-hidden bg-[#1a1a1a] border border-white/5">
                          <img
                            src={s.movie.poster}
                            alt={s.movie.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.opacity =
                                "0.3";
                            }}
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-10 h-10 shrink-0 rounded-md flex items-center justify-center border ${
                            s.type === "recent"
                              ? "bg-white/5 border-white/10 text-white/50"
                              : s.type === "genre"
                              ? "bg-purple-500/10 border-purple-500/20 text-purple-400"
                              : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                          }`}
                        >
                          {s.type === "recent" ? (
                            <History className="w-4 h-4" />
                          ) : s.type === "genre" ? (
                            <Hash className="w-4 h-4" />
                          ) : (
                            <Calendar className="w-4 h-4" />
                          )}
                        </div>
                      )}

                      {/* Label */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="notranslate text-sm font-medium text-white truncate" translate="no">
                            <HighlightMatch
                              text={s.label}
                              query={searchQuery}
                            />
                          </p>
                          {s.type === "trending" && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-500/20 text-orange-400 uppercase">
                              Hot
                            </span>
                          )}
                          {s.type === "movie" && s.movie?.isNew && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-600/20 text-red-400 uppercase">
                              New
                            </span>
                          )}
                        </div>
                        {s.meta && (
                          <p className="text-[11px] text-white/40 truncate mt-0.5">
                            {s.meta}
                          </p>
                        )}
                        {s.movie && (
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {s.movie.genres.slice(0, 3).map((g) => (
                              <span
                                key={g}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/40"
                              >
                                {g}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action hint */}
                      {isActive && (
                        <div className="hidden sm:flex items-center gap-1 text-[10px] text-white/40 shrink-0">
                          <CornerDownLeft className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Footer with shortcut hints */}
              <div className="relative px-4 py-2 border-t border-white/5 flex items-center justify-between text-[10px] text-white/30">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <kbd className="flex items-center justify-center w-4 h-4 rounded bg-white/5 border border-white/10">
                      <ArrowUp className="w-2 h-2" />
                    </kbd>
                    <kbd className="flex items-center justify-center w-4 h-4 rounded bg-white/5 border border-white/10">
                      <ArrowDown className="w-2 h-2" />
                    </kbd>
                    <span>navigasi</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="flex items-center justify-center px-1 h-4 rounded bg-white/5 border border-white/10 font-mono">
                      ↵
                    </kbd>
                    <span>pilih</span>
                  </span>
                  <span className="hidden sm:flex items-center gap-1">
                    <kbd className="flex items-center justify-center px-1 h-4 rounded bg-white/5 border border-white/10 font-mono">
                      esc
                    </kbd>
                    <span>tutup</span>
                  </span>
                </div>
                <img src={BRAND_LOGO_URL} alt={BRAND_NAME} className="h-3 w-auto object-contain opacity-60" draggable={false} />
              </div>
            </div>
          </motion.div>
        )}
        {open && suggestions.length === 0 && searchQuery.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-full left-0 right-0 mt-2 z-50"
          >
            <div className="rounded-2xl bg-[#0f0808]/98 backdrop-blur-xl border border-white/10 shadow-2xl p-6 text-center">
              <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-white/5 flex items-center justify-center">
                <Search className="w-4 h-4 text-white/30" />
              </div>
              <p className="text-sm font-medium text-white/60">
                Tidak ada hasil untuk{" "}
                <span className="text-orange-400">"{searchQuery}"</span>
              </p>
              <p className="text-xs text-white/30 mt-1">
                Coba kata kunci lain atau jelajahi genre
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Navbar({
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  onSelectMovie,
  recentSearches,
  addRecentSearch,
  selectedGenre,
  setSelectedGenre,
}: {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTab: string;
  setActiveTab: (t: string) => void;
  onSelectMovie: (m: Movie) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  selectedGenre: string;
  setSelectedGenre: (g: string) => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [genreOpen, setGenreOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const genreRef = useRef<HTMLDivElement>(null);
  const libraryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keep desktop search stable and prevent mobile-expanded leftovers on resize
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setSearchExpanded(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Close genre dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (genreRef.current && !genreRef.current.contains(e.target as Node)) {
        setGenreOpen(false);
      }
      if (libraryRef.current && !libraryRef.current.contains(e.target as Node)) {
        setLibraryOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const { favorites, myList, history, user, openAuth, signOut } = useUserData();

  // Top navbar tabs (with library moved to Account dropdown)
  const tabs = [
    { id: "home", label: "Home", icon: MonitorPlay, badge: 0 },
    { id: "movie", label: "Movie", icon: FilmIcon, badge: 0 },
    { id: "tv", label: "TV", icon: Tv, badge: 0 },
  ];

  const isGenreActive = selectedGenre !== "All";

  return (
    <motion.nav
      initial={false}
      animate={{
        paddingTop: scrolled ? 12 : 0,
        paddingLeft: scrolled ? 12 : 0,
        paddingRight: scrolled ? 12 : 0,
      }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      <motion.div
        initial={false}
        animate={{
          borderRadius: scrolled ? 20 : 0,
          maxWidth: scrolled ? 1180 : 99999,
        }}
        transition={{ type: "spring", stiffness: 240, damping: 30 }}
        className={`mx-auto overflow-visible relative transition-[background,box-shadow,border-color] duration-500 ${
          scrolled
            ? "bg-[#100808]/70 backdrop-blur-2xl shadow-2xl shadow-black/60"
            : "bg-gradient-to-b from-[#0a0a0a]/90 via-[#0a0a0a]/60 to-transparent"
        }`}
      >
        {/* subtle inner glow when floating */}
        {scrolled && (
          <div className="pointer-events-none absolute inset-0 rounded-[20px] overflow-hidden">
            <div className="absolute -top-12 -left-12 w-44 h-44 bg-red-600/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -right-12 w-44 h-44 bg-orange-500/10 rounded-full blur-3xl" />
          </div>
        )}

        <div
          className={`relative flex items-center justify-between gap-4 transition-all duration-300 ${
            scrolled ? "h-14 px-4" : "h-16 px-4 sm:px-6 lg:px-8"
          }`}
        >
          {/* Logo */}
          <div className="flex items-center shrink-0">
            <img
              src={BRAND_LOGO_URL}
              alt={BRAND_NAME}
              className={`w-auto object-contain drop-shadow-[0_6px_18px_rgba(249,115,22,0.35)] transition-all ${
                scrolled ? "h-7" : "h-9"
              }`}
              draggable={false}
            />
          </div>

          {/* Search: desktop always visible, mobile expandable */}
          <div className={`flex-1 flex justify-end transition-all ${scrolled ? "md:max-w-md" : "md:max-w-xl"}`}>
            {/* Desktop Search (always visible) */}
            <div className="hidden lg:block w-full">
              <SearchBox
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onSelectMovie={onSelectMovie}
                recentSearches={recentSearches}
                addRecentSearch={addRecentSearch}
                isExpanded={true}
                setIsExpanded={() => {}}
                allowCollapse={false}
              />
            </div>
            {/* Mobile Search (expandable) - only show if mobile menu is NOT open to avoid double UI */}
            {!mobileMenuOpen && (
              <div className={`lg:hidden transition-all duration-300 w-full flex justify-end ${searchExpanded ? "max-w-full" : "max-w-[40px]"}`}>
                <SearchBox
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  onSelectMovie={onSelectMovie}
                  recentSearches={recentSearches}
                  addRecentSearch={addRecentSearch}
                  isExpanded={searchExpanded}
                  setIsExpanded={setSearchExpanded}
                />
              </div>
            )}
          </div>

          {/* Desktop Tabs (with smooth layoutId pill) - Hides when searching */}
          <div className={`hidden lg:flex items-center gap-0.5 relative transition-all duration-300 ${searchExpanded ? "opacity-0 invisible w-0 overflow-hidden" : "opacity-100 visible"}`}>
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "text-red-300"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {/* Active background pill (shared layoutId for smooth slide) */}
                  {isActive && (
                    <motion.div
                      layoutId="navActivePill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-br from-red-600/25 to-orange-500/15 border border-red-500/30 shadow-inner"
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    <tab.icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    {tab.badge > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 22 }}
                        className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                          isActive
                            ? "bg-red-500 text-white"
                            : "bg-white/10 text-white/70"
                        }`}
                      >
                        {tab.badge}
                      </motion.span>
                    )}
                  </span>
                </button>
              );
            })}

            {/* Genre dropdown */}
            <div ref={genreRef} className="relative">
              <button
                onClick={() => setGenreOpen((v) => !v)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isGenreActive || genreOpen
                    ? "text-orange-300"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {isGenreActive && (
                  <motion.div
                    layoutId="navActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-br from-orange-500/25 to-red-500/15 border border-orange-500/30 shadow-inner"
                  />
                )}
                <span className="relative flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Genre</span>
                  {isGenreActive && (
                    <span className="px-1.5 py-0.5 rounded-md bg-orange-500/30 text-orange-200 text-[10px] font-bold">
                      {selectedGenre}
                    </span>
                  )}
                  <motion.span
                    animate={{ rotate: genreOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="w-3 h-3" />
                  </motion.span>
                </span>
              </button>

              <AnimatePresence>
                {genreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute top-full right-0 mt-2 w-72 z-50"
                  >
                    <div className="relative overflow-hidden rounded-2xl bg-[#100808]/95 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/70 p-3">
                      <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
                      <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-red-600/15 blur-3xl pointer-events-none" />

                      <div className="relative">
                        <div className="flex items-center justify-between mb-2.5 px-1">
                          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                            Filter Genre
                          </span>
                          {isGenreActive && (
                            <button
                              onClick={() => {
                                setSelectedGenre("All");
                                setGenreOpen(false);
                              }}
                              className="text-[10px] text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1"
                            >
                              <X className="w-2.5 h-2.5" /> reset
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto custom-scroll pr-1">
                          {allGenres.map((g) => {
                            const active = selectedGenre === g;
                            return (
                              <button
                                key={g}
                                onClick={() => {
                                  setSelectedGenre(g);
                                  setGenreOpen(false);
                                }}
                                className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left ${
                                  active
                                    ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-md shadow-red-900/30"
                                    : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/5"
                                }`}
                              >
                                {active && <Check className="w-3 h-3 shrink-0" />}
                                <span className="truncate">{g}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Library / Account dropdown */}
            <div ref={libraryRef} className="relative">
              <button
                onClick={() => setLibraryOpen((v) => !v)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  libraryOpen ? "text-red-300" : "text-white/60 hover:text-white"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Account</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${libraryOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {libraryOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute top-full right-0 mt-2 w-72 z-50"
                  >
                    <div className="rounded-2xl bg-[#100808]/95 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/70 p-3 space-y-2">
                      <button
                        onClick={user ? signOut : openAuth}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-left hover:bg-white/10"
                      >
                        {user?.picture ? (
                          <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <LogIn className="w-4 h-4 text-orange-400" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-white">{user ? user.name : "Sign in with Google"}</p>
                          <p className="text-[10px] text-white/35">{user ? user.email || user.provider : "Use account name for comments"}</p>
                        </div>
                      </button>
                      {[
                        { id: "mylist", label: "My List", icon: Bookmark, badge: myList.length },
                        { id: "favorites", label: "Favorites", icon: Heart, badge: favorites.length },
                        { id: "history", label: "History", icon: History, badge: history.length },
                      ].map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            setLibraryOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm text-white/70 hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <item.icon className="w-4 h-4" />
                            {item.label}
                          </span>
                          {item.badge > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center bg-red-500 text-white">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      ))}
                      <div className="pt-2 border-t border-white/5 flex items-center justify-between px-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Language</span>
                        <LanguageSwitcher compact />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`lg:hidden text-white/60 hover:text-white rounded-lg hover:bg-white/5 transition-all duration-300 ${
              searchExpanded ? "w-0 p-0 opacity-0 overflow-hidden" : "p-2 w-9 h-9 opacity-100 visible"
            }`}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Search & Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden overflow-visible bg-[#070707]/98 backdrop-blur-2xl"
            >
              <div className="px-4 py-4 space-y-4">
                {/* Search bar inside menu - only one search UI active at a time */}
                <SearchBox
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  onSelectMovie={(m) => {
                    onSelectMovie(m);
                    setMobileMenuOpen(false);
                  }}
                  recentSearches={recentSearches}
                  addRecentSearch={addRecentSearch}
                  isExpanded={true}
                  setIsExpanded={() => {}}
                  allowCollapse={false}
                />
                <div className="grid grid-cols-2 gap-2">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`relative flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        activeTab === tab.id
                          ? "bg-gradient-to-br from-red-600/25 to-orange-500/15 text-red-300 border border-red-500/30"
                          : "text-white/60 hover:text-white hover:bg-white/5 border border-white/5"
                      }`}
                    >
                      <tab.icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                      {tab.badge > 0 && (
                        <span className="min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center bg-red-500 text-white">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {/* Mobile Genre */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                      Genre
                    </span>
                    {isGenreActive && (
                      <button
                        onClick={() => setSelectedGenre("All")}
                        className="text-[10px] text-orange-400 font-semibold flex items-center gap-1"
                      >
                        <X className="w-2.5 h-2.5" /> reset
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {allGenres.map((g) => {
                      const active = selectedGenre === g;
                      return (
                        <button
                          key={g}
                          onClick={() => {
                            setSelectedGenre(g);
                            setMobileMenuOpen(false);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                            active
                              ? "bg-gradient-to-r from-red-600 to-orange-500 text-white"
                              : "bg-white/5 text-white/60 border border-white/5"
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Language Switcher */}
                <div className="md:hidden flex items-center justify-between gap-3 pt-2 border-t border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                    Language
                  </span>
                  <LanguageSwitcher />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.nav>
  );
}

function HeroSection({
  movies: heroList,
  onPlay,
}: {
  movies: Movie[];
  onPlay: (m: Movie) => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!heroList || heroList.length <= 1) return;
    const timer = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % heroList.length);
    }, 10000);
    return () => clearTimeout(timer);
  }, [currentIndex, heroList]);

  if (!heroList || heroList.length === 0) return null;
  const movie = heroList[currentIndex];

  return (
    <div className="relative w-full aspect-video max-h-[80vh]">
      {/* 16:9 hero billboard (no longer sticky / fullscreen) */}
      <div className="relative w-full h-full overflow-hidden">
        {/* Crossfade image */}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={movie.id}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${movie.backdrop})` }}
          />
        </AnimatePresence>

        {/* Bottom fade only — no left/right fade */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(to top,
              #0a0a0a 0%,
              rgba(10,10,10,0.85) 14%,
              rgba(10,10,10,0.4) 40%,
              rgba(10,10,10,0.1) 65%,
              transparent 100%)`,
          }}
        />

        {/* Top fade for navbar */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, rgba(10,10,10,0.5) 0%, transparent 18%)`,
          }}
        />

        {/* Text content */}
        <div className="absolute inset-0 z-10 flex items-end px-4 sm:px-6 lg:px-12 pb-8 md:pb-12">
          <div className="max-w-3xl w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={movie.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                <div className="flex items-center gap-2 mb-4">
                  {movie.studio && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white/85 text-[10px] font-black tracking-[0.12em] uppercase border border-white/10 backdrop-blur-md shadow-sm">
                      {movie.studio}
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-lg bg-yellow-500/15 text-yellow-300 text-[10px] font-black uppercase tracking-[0.12em] border border-yellow-400/20">
                    HDR
                  </span>
                  {movie.isNew && (
                    <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-black uppercase tracking-[0.12em] shadow-lg shadow-red-900/40">
                      New
                    </span>
                  )}
                </div>

                <h1 className="notranslate text-3xl md:text-4xl lg:text-5xl font-black text-white mb-3 leading-[0.95] tracking-tight drop-shadow-2xl" translate="no">
                  {movie.title}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-white/60 mb-3">
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/40 border border-white/5 backdrop-blur-md">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span className="text-white font-semibold">{movie.rating}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {movie.year}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {movie.duration}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {movie.genres.map((g) => (
                      <span
                        key={g}
                        className="px-2 py-0.5 rounded-md bg-white/10 text-white/80 text-xs border border-white/5"
                      >
                        {g}
                      </span>
                    ))}
                  </span>
                </div>

                <p className="text-white/70 text-xs md:text-sm leading-relaxed mb-4 line-clamp-2 drop-shadow-md">
                  {movie.synopsis}
                </p>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onPlay(movie)}
                    className="group flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-black text-sm tracking-tight bg-gradient-to-r from-red-600 via-red-500 to-orange-500 hover:from-red-500 hover:to-orange-400 border border-white/10 shadow-[0_10px_30px_rgba(220,38,38,.35)] transition-all hover:scale-[1.03] active:scale-95"
                  >
                    <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center group-hover:bg-white/25 transition-colors">
                      <Play className="w-3.5 h-3.5 fill-white" />
                    </span>
                    Watch Now
                  </button>
                  <button
                    onClick={() => onPlay(movie)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition-all border border-white/10 backdrop-blur-md text-sm"
                  >
                    <Info className="w-4 h-4" />
                    Details
                  </button>
                </div>

              </motion.div>
            </AnimatePresence>
            {/* Hero progress stays fixed while text transitions */}
            <div className="mt-3 inline-flex items-center gap-2 h-5">
              {heroList.map((m, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={m.id}
                    onClick={() => setCurrentIndex(idx)}
                    title={m.title}
                    className={`relative overflow-hidden rounded-full flex items-center transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? "w-10 h-1.5 bg-white/15 shadow-[0_0_10px_rgba(249,115,22,.28)]"
                        : "w-1.5 h-1.5 bg-white/35 hover:bg-white/55"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute top-0 left-0 bottom-0 rounded-full bg-gradient-to-r from-red-600 to-orange-500 shadow-[0_0_7px_rgba(239,68,68,0.65)]"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 10, ease: "linear" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MovieCard({
  movie,
  onClick,
  index,
  progress,
  onRemove,
  removeLabel,
}: {
  movie: Movie;
  onClick: (m: Movie) => void;
  index: number;
  /** 0..1 watched progress (optional) */
  progress?: number;
  /** optional remove button (history/favorite/mylist views) */
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const {
    isFavorite,
    isInMyList,
    toggleFavorite,
    toggleMyList,
  } = useUserData();
  const [shareOpen, setShareOpen] = useState(false);
  const fav = isFavorite(movie.id);
  const inList = isInMyList(movie.id);

  const stop = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.4) }}
        onClick={() => onClick(movie)}
        className="group cursor-pointer"
      >
        <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#1a1a1a] border border-white/5 hover:border-red-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-red-900/20 hover:-translate-y-1">
          {/* Poster */}
          <img
            src={movie.poster}
            alt={movie.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.src = FALLBACK_POSTER_URL;
              img.style.objectFit = "contain";
              img.style.padding = "18px";
              img.style.opacity = "0.22";
              img.style.background = "#0f0f0f";
              img.style.filter = "grayscale(1) contrast(0.95)";
            }}
          />

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-60 group-hover:opacity-90 transition-opacity" />

          {/* Play Button */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
            <div className="w-14 h-14 rounded-full bg-red-600/90 flex items-center justify-center shadow-lg shadow-red-900/50 backdrop-blur-sm transform scale-75 group-hover:scale-100 transition-transform">
              <Play className="w-6 h-6 text-white fill-white ml-1" />
            </div>
          </div>

          {/* Quick action buttons (top-right, on hover) */}
          <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                stop(e);
                toggleFavorite(movie);
              }}
              title={fav ? "Hapus dari Favorit" : "Tambah ke Favorit"}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
                fav
                  ? "bg-red-600 text-white shadow-lg shadow-red-900/50"
                  : "bg-black/60 text-white hover:bg-red-600/80"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${fav ? "fill-white" : ""}`}
              />
            </button>
            <button
              onClick={(e) => {
                stop(e);
                toggleMyList(movie);
              }}
              title={inList ? "Hapus dari My List" : "Tambah ke My List"}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
                inList
                  ? "bg-orange-500 text-white shadow-lg shadow-orange-900/50"
                  : "bg-black/60 text-white hover:bg-orange-500/80"
              }`}
            >
              {inList ? (
                <Check className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={(e) => {
                stop(e);
                setShareOpen(true);
              }}
              title="Bagikan"
              className="w-8 h-8 rounded-full bg-black/60 text-white hover:bg-white/20 backdrop-blur-md flex items-center justify-center transition-all"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {onRemove && (
              <button
                onClick={(e) => {
                  stop(e);
                  onRemove();
                }}
                title={removeLabel || "Hapus"}
                className="w-8 h-8 rounded-full bg-black/60 text-white hover:bg-red-700/80 backdrop-blur-md flex items-center justify-center transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Top-left status badges (favorite/mylist persistent indicator) */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {movie.isNew && (
              <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-bold uppercase">
                New
              </span>
            )}
            {movie.isTrending && (
              <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-[10px] font-bold uppercase">
                Trending
              </span>
            )}
            <div className="flex gap-1 mt-0.5">
              {fav && (
                <span className="w-5 h-5 rounded-md bg-red-600/90 backdrop-blur flex items-center justify-center">
                  <Heart className="w-2.5 h-2.5 text-white fill-white" />
                </span>
              )}
              {inList && (
                <span className="w-5 h-5 rounded-md bg-orange-500/90 backdrop-blur flex items-center justify-center">
                  <BookmarkCheck className="w-3 h-3 text-white" />
                </span>
              )}
            </div>
          </div>

          {/* Rating - moved bottom-left under info to leave space for actions */}
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm group-hover:opacity-0 transition-opacity">
            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
            <span className="text-xs font-bold text-white">{movie.rating}</span>
          </div>

          {/* Info */}
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <h3 className="notranslate text-sm font-bold text-white line-clamp-2 mb-1 group-hover:text-red-400 transition-colors" translate="no">
              {movie.title}
            </h3>
            <div className="flex items-center gap-2 text-[11px] text-white/50">
              <span>{movie.year}</span>
              <span className="w-1 h-1 rounded-full bg-white/30" />
              <span>{movie.duration}</span>
            </div>
            {/* Watch progress bar */}
            {typeof progress === "number" && progress > 0 && (
              <div className="mt-2 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-orange-400"
                  style={{ width: `${Math.min(progress * 100, 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {shareOpen && (
          <ShareDialog movie={movie} onClose={() => setShareOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}

function MovieModal({
  movie,
  onClose,
  onSwitchMovie,
  onWatch,
}: {
  movie: Movie;
  onClose: () => void;
  onSwitchMovie: (m: Movie) => void;
  onWatch: (m: Movie) => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const {
    isFavorite,
    isInMyList,
    toggleFavorite,
    toggleMyList,
  } = useUserData();
  const fav = isFavorite(movie.id);
  const inList = isInMyList(movie.id);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Re-init when movie changes
  useEffect(() => {
    setIsPlaying(false);
  }, [movie.id]);

  const handlePlayTrailer = () => {
    setIsPlaying(true);
  };

  const handleWatchMovie = () => {
    onWatch(movie);
  };

  // Mark unused vars used to avoid TS errors (kept for API compat)
  void onSwitchMovie;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Modal Content (Netflix-style preview) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: "spring", damping: 26, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#111] rounded-2xl border border-white/10 shadow-2xl"
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 border border-white/10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Trailer / preview area */}
        <div className="relative aspect-video bg-black rounded-t-2xl overflow-hidden">
          {isPlaying ? (
            <iframe
              src={movie.embedUrl + "?autoplay=1&rel=0&modestbranding=1"}
              title={movie.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center relative">
              <img
                src={movie.backdrop}
                alt={movie.title}
                className="absolute inset-0 w-full h-full object-cover opacity-60"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-transparent" />
              <button
                onClick={handlePlayTrailer}
                className="relative z-10 w-20 h-20 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center shadow-2xl shadow-red-900/50 transition-all hover:scale-110 active:scale-95"
              >
                <Play className="w-8 h-8 text-white fill-white ml-1" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom info & actions (Netflix-style) */}
        <div className="p-5 md:p-7">
          <div className="flex flex-col md:flex-row md:items-start gap-5">
            <div className="hidden md:block w-32 shrink-0">
              <div className="aspect-[2/3] rounded-xl overflow-hidden border border-white/10">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    img.src = FALLBACK_POSTER_URL;
                    img.style.objectFit = "contain";
                    img.style.padding = "14px";
                    img.style.opacity = "0.22";
                    img.style.background = "#0f0f0f";
                    img.style.filter = "grayscale(1) contrast(0.95)";
                  }}
                />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                {movie.kind === "tv" && (
                  <span className="text-[10px] font-bold uppercase tracking-widest bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded">
                    TV Series
                  </span>
                )}
                {movie.isNew && (
                  <span className="text-[10px] font-bold uppercase tracking-widest bg-red-600 text-white px-2 py-0.5 rounded">
                    New
                  </span>
                )}
              </div>
              <h2
                className="notranslate text-xl md:text-2xl font-black text-white mb-2"
                translate="no"
              >
                {movie.title}
              </h2>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="notranslate text-white/40 text-xs mb-3" translate="no">
                  {movie.originalTitle}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-white/55 mb-4">
                <span className="flex items-center gap-1 text-yellow-400">
                  <Star className="w-3 h-3 fill-yellow-400" />
                  {movie.rating}
                </span>
                <span>{movie.year}</span>
                <span>{movie.duration}</span>
                {movie.studio && <span>· {movie.studio}</span>}
              </div>
              <p className="text-white/55 text-sm leading-relaxed mb-5 line-clamp-4">
                {movie.synopsis}
              </p>

              {/* Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleWatchMovie}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white rounded-xl font-bold text-sm transition-all hover:scale-105 active:scale-95 shadow-lg shadow-red-900/40"
                >
                  <Play className="w-4 h-4 fill-white" />
                  {movie.kind === "tv" ? "Watch Episodes" : "Watch Movie"}
                </button>
                <button
                  onClick={() => toggleFavorite(movie)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border ${
                    fav
                      ? "bg-red-600 border-red-500 text-white"
                      : "bg-white/5 border-white/10 text-white/70 hover:text-white"
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${fav ? "fill-white" : ""}`} />
                  {fav ? "Favorited" : "Favorite"}
                </button>
                <button
                  onClick={() => toggleMyList(movie)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border ${
                    inList
                      ? "bg-orange-500 border-orange-400 text-white"
                      : "bg-white/5 border-white/10 text-white/70 hover:text-white"
                  }`}
                >
                  {inList ? (
                    <BookmarkCheck className="w-3.5 h-3.5" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  {inList ? "Saved" : "My List"}
                </button>
                <button
                  onClick={() => setShareOpen(true)}
                  className="flex items-center gap-2 px-3 py-2.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-xs font-bold border border-white/10"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {shareOpen && (
          <ShareDialog movie={movie} onClose={() => setShareOpen(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function StatsCard({
  value,
  label,
  icon: Icon,
  color,
}: {
  value: string | number;
  label: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-white/[0.03] border border-white/5 p-4 hover:border-white/10 transition-all group">
      <div
        className={`absolute top-0 right-0 w-20 h-20 ${color} opacity-10 blur-2xl rounded-full group-hover:opacity-20 transition-opacity`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-2xl font-black text-white">{value}</p>
          <p className="text-xs text-white/40 mt-1">{label}</p>
        </div>
        <div
          className={`w-9 h-9 rounded-lg ${color} bg-opacity-10 flex items-center justify-center`}
        >
          <Icon className={`w-4 h-4 ${color.replace("bg-", "text-")}`} />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  // Boot loading handled by HTML fallback — no React overlay needed
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [watchMovie, setWatchMovie] = useState<Movie | null>(null);
  const [browseModal, setBrowseModal] = useState<{
    title: string;
    movies: Movie[];
  } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return localStorage.getItem("vinet-admin-auth") === "true";
    } catch {
      return false;
    }
  });
  const isMobile = useIsMobile();

  const [route, setRoute] = useState<AppRoute>(() => readRouteFromLocation());
  useEffect(() => {
    const syncRoute = () => setRoute(readRouteFromLocation());
    const onRouteChange = () => syncRoute();
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("vinet:routechange", onRouteChange);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("vinet:routechange", onRouteChange);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash) return;
    const nextRoute = readRouteFromLocation();
    if (nextRoute.name === "stream" && nextRoute.slug) {
      navigateToRoute(streamRoute(nextRoute.slug), { replace: true });
    } else if (nextRoute.name === "admin") {
      navigateToRoute(adminRoute(), { replace: true });
    } else if (nextRoute.name === "login") {
      navigateToRoute(loginRoute(), { replace: true });
    }
  }, []);

  const isAdminRoute = route.name === "admin";
  const isLoginRoute = route.name === "login";

  const openAdminRoute = () => {
    navigateToRoute(adminRoute());
  };

  const handleAdminLogin = () => {
    setIsAdmin(true);
    openAdminRoute();
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("vinet-admin-auth");
    setIsAdmin(false);
    navigateToRoute(homeRoute(), { replace: true });
  };
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("vinet-recent");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (route.name !== "stream") {
      setWatchMovie(null);
      return;
    }

    const nextMovie = movieFromRoute(route);
    if (!nextMovie) {
      navigateToRoute(homeRoute(), { replace: true });
      setWatchMovie(null);
      return;
    }

    setWatchMovie(nextMovie);
  }, [route]);

  const openStream = useCallback((movie: Movie) => {
    setSelectedMovie(null);
    setWatchMovie(movie);
    navigateToRoute(streamRoute(slugifyTitle(movie.title)));
  }, []);

  const closeStream = useCallback(() => {
    setWatchMovie(null);
    navigateToRoute(homeRoute());
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    if (!q.trim()) return;
    setRecentSearches((prev) => {
      const next = [q, ...prev.filter((r) => r !== q)].slice(0, 6);
      try {
        localStorage.setItem("vinet-recent", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Basic anti-copy / anti-drag protection (not foolproof)
  useEffect(() => {
    const block = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "u", "s", "p"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      if (e.key === "F12") e.preventDefault();
    };
    document.addEventListener("contextmenu", block);
    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("selectstart", block);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("selectstart", block);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Boot loading handled by HTML fallback

  const filteredMovies = useMemo(() => {
    let result = [...movies];

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.originalTitle?.toLowerCase().includes(q) ||
          m.year.toString().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q))
      );
    }

    // Tab filter
    if (activeTab === "terbaru") {
      result = result.filter((m) => m.isNew);
    } else if (activeTab === "populer") {
      result = result.filter((m) => m.isTrending);
    } else if (activeTab === "movie") {
      result = result.filter((m) => (m.kind || "movie") === "movie");
    } else if (activeTab === "tv") {
      result = result.filter((m) => m.kind === "tv");
    }

    // Genre filter
    if (selectedGenre !== "All") {
      result = result.filter((m) => m.genres.includes(selectedGenre));
    }

    return result;
  }, [searchQuery, activeTab, selectedGenre]);

  const sectionTitle =
    activeTab === "terbaru"
      ? "Latest Movies"
      : activeTab === "populer"
      ? "Popular Movies"
      : activeTab === "movie"
      ? "Movies"
      : activeTab === "tv"
      ? "TV Series"
      : searchQuery
      ? `Search Results "${searchQuery}"`
      : selectedGenre !== "All"
      ? `Genre: ${selectedGenre}`
      : "All Movies";

  const userData = useUserData();

  // Build movie lists from user data (preserve user's add order)
  const favoriteMovies = useMemo(
    () =>
      userData.favorites
        .map((id) => movies.find((m) => m.id === id))
        .filter((m): m is Movie => Boolean(m)),
    [userData.favorites]
  );
  const myListMovies = useMemo(
    () =>
      userData.myList
        .map((id) => movies.find((m) => m.id === id))
        .filter((m): m is Movie => Boolean(m)),
    [userData.myList]
  );
  const historyMovies = useMemo(
    () =>
      userData.history
        .map((h) => {
          const movie = movies.find((m) => m.id === h.movieId);
          return movie ? { movie, entry: h } : null;
        })
        .filter((x): x is { movie: Movie; entry: typeof userData.history[0] } =>
          Boolean(x)
        ),
    [userData.history]
  );

  // Auto-scroll to section when tab changes
  useEffect(() => {
    const idMap: Record<string, string> = {
      home: "section-home",
      terbaru: "section-terbaru",
      populer: "section-populer",
      mylist: "section-mylist",
      favorites: "section-favorites",
      history: "section-history",
    };
    const id = idMap[activeTab] || "section-home";
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }, [activeTab]);

  const newMovies = useMemo(
    () =>
      [...movies]
        .filter((m) => m.isNew)
        .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime()),
    []
  );
  const popularMovies = useMemo(() => movies.filter((m) => m.isTrending), []);
  const newestPreview = useMemo(() => newMovies.slice(0, 12), [newMovies]);
  const popularPreview = useMemo(() => popularMovies.slice(0, 12), [popularMovies]);
  // Reverse movies to show latest uploads first.
  // Keep rows full: mobile = 3 cols x 4 rows, desktop = 10 cols x 4 rows.
  const allPreview = useMemo(
    () => [...movies].reverse().slice(0, isMobile ? 12 : 40),
    [isMobile]
  );
  const heroMovies = useMemo(() => {
    const list = movies.filter((m) => m.isHero).slice(0, 10);
    if (list.length < 10) {
      const more = movies.filter((m) => !m.isHero && m.isTrending).slice(0, 10 - list.length);
      return [...list, ...more];
    }
    return list;
  }, []);

  // When searching or filtering by genre, show single results section
  const isFiltering =
    searchQuery.trim() !== "" ||
    selectedGenre !== "All" ||
    activeTab === "movie" ||
    activeTab === "tv";
  // When viewing a personal collection tab, show only that section
  const isPersonalTab =
    activeTab === "mylist" ||
    activeTab === "favorites" ||
    activeTab === "history";

  if (isLoginRoute) {
    return <AuthModal open onClose={userData.closeAuth} asPage />;
  }

  if (isAdminRoute) {
    return isAdmin ? (
      <AdminDashboard onLogout={handleAdminLogout} />
    ) : (
      <AdminLogin onLogin={handleAdminLogin} />
    );
  }

  if (watchMovie) {
    return (
      <StreamingPage
        movie={watchMovie}
        onClose={closeStream}
        onSwitchMovie={openStream}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">
      {/* Background ambient orbs - desktop only (too heavy for mobile) */}
      {!isMobile && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-red-600/10 blur-[120px]" />
          <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full bg-orange-500/10 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 w-[600px] h-[600px] rounded-full bg-red-900/10 blur-[120px]" />
        </div>
      )}

      <div className="relative">
        {/* Navbar: mobile = lightweight fixed bar, desktop = full animated navbar */}
        {isMobile ? (
          <MobileNav
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            selectedGenre={selectedGenre}
            setSelectedGenre={setSelectedGenre}
          />
        ) : (
          <Navbar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onSelectMovie={setSelectedMovie}
            recentSearches={recentSearches}
            addRecentSearch={addRecentSearch}
            selectedGenre={selectedGenre}
            setSelectedGenre={setSelectedGenre}
          />
        )}

        {/* Hero Section - 16:9 billboard */}
        {!isFiltering && !isPersonalTab && (
          <section
            id="section-home"
            className="relative flex flex-col pt-14 md:pt-16"
          >
            {/* Mobile: lightweight 16:9 hero */}
            {isMobile ? (
              <MobileHero movies={heroMovies} onPlay={setSelectedMovie} />
            ) : (
              <HeroSection movies={heroMovies} onPlay={setSelectedMovie} />
            )}

            {/* Stats cards — hidden on mobile to save space/render */}
            {!isMobile && (
              <div className="relative z-10 bg-[#0a0a0a]">
                <div className="w-full px-4 sm:px-6 lg:px-12 pt-6 pb-8">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-7xl mx-auto">
                    <StatsCard value={movies.length} label="Total Judul" icon={Film} color="bg-red-500" />
                    <StatsCard value={newMovies.length} label="New Movies" icon={Sparkles} color="bg-orange-500" />
                    <StatsCard value={popularMovies.length} label="Lagi Trending" icon={TrendingUp} color="bg-yellow-500" />
                    <StatsCard value={allGenres.length - 1} label="Genre Tersedia" icon={Filter} color="bg-purple-500" />
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Search/Filter Results Section (only when filtering) */}
        {isFiltering && (
          <section className="min-h-screen pt-24 px-4 sm:px-6 lg:px-12 pb-16">
            <SectionBlock
              title={sectionTitle}
              count={filteredMovies.length}
              showFilters={showFilters}
              setShowFilters={setShowFilters}
              selectedGenre={selectedGenre}
              setSelectedGenre={setSelectedGenre}
              onReset={() => {
                setSelectedGenre("All");
                setSearchQuery("");
                setActiveTab("home");
              }}
              hasReset
            />
            {filteredMovies.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 md:gap-3">
                {filteredMovies.map((movie, index) => (
                  <LazyRender key={movie.id}>
                    {isMobile ? (
                      <MobileMovieCard movie={movie} onClick={setSelectedMovie} />
                    ) : (
                      <MovieCard movie={movie} onClick={setSelectedMovie} index={index} />
                    )}
                  </LazyRender>
                ))}
              </div>
            ) : (
              <EmptyState />
            )}
          </section>
        )}

        {/* Terbaru Section */}
        {!isFiltering && !isPersonalTab && (
          <section
            id="section-terbaru"
            className="relative z-10 bg-[#0a0a0a] px-4 sm:px-6 lg:px-12 py-6 border-t border-white/5"
          >
            <div className="max-w-[1800px] mx-auto">
              <SectionHeader
                title="Latest Movies"
                description="Sorted by theatrical release date"
                icon={Sparkles}
                accent="from-orange-500 to-yellow-500"
                count={newMovies.length}
                onViewAll={newMovies.length > 12 ? () => setBrowseModal({ title: "Latest Movies", movies: newMovies }) : undefined}
              />
              {newMovies.length > 0 ? (
                <>
                  <div className="mt-3 grid auto-cols-[calc((100%-1.5rem)/3)] sm:auto-cols-[calc((100%-2.25rem)/4)] lg:auto-cols-[calc((100%-6.75rem)/10)] grid-flow-col gap-3 pb-2 custom-scroll snap-x snap-mandatory overflow-x-auto">
                    {newestPreview.map((movie, index) => (
                      <div
                        key={movie.id}
                        className="shrink-0 snap-start"
                      >
                        <LazyRender>
                          {isMobile ? (
                            <MobileMovieCard movie={movie} onClick={setSelectedMovie} />
                          ) : (
                            <MovieCard movie={movie} onClick={setSelectedMovie} index={index} />
                          )}
                        </LazyRender>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState />
              )}
            </div>
          </section>
        )}

        {/* Populer Section */}
        {!isFiltering && !isPersonalTab && (
          <section
            id="section-populer"
            className="relative z-10 bg-[#0a0a0a] px-4 sm:px-6 lg:px-12 py-6 border-t border-white/5"
          >
            <div className="max-w-[1800px] mx-auto">
              <SectionHeader
                title="Popular Movies"
                description="Most watched this week"
                icon={Flame}
                accent="from-red-500 to-orange-500"
                count={popularMovies.length}
                onViewAll={popularMovies.length > 12 ? () => setBrowseModal({ title: "Popular Movies", movies: popularMovies }) : undefined}
              />
              {popularMovies.length > 0 ? (
                <>
                  <div className="mt-3 grid auto-cols-[calc((100%-1.5rem)/3)] sm:auto-cols-[calc((100%-2.25rem)/4)] lg:auto-cols-[calc((100%-6.75rem)/10)] grid-flow-col gap-3 pb-2 custom-scroll snap-x snap-mandatory overflow-x-auto">
                    {popularPreview.map((movie, index) => (
                      <div
                        key={movie.id}
                        className="shrink-0 snap-start"
                      >
                        <LazyRender>
                          {isMobile ? (
                            <MobileMovieCard movie={movie} onClick={setSelectedMovie} />
                          ) : (
                            <MovieCard movie={movie} onClick={setSelectedMovie} index={index} />
                          )}
                        </LazyRender>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState />
              )}
            </div>
          </section>
        )}

        {/* All Movies Section */}
        {!isFiltering && !isPersonalTab && (
          <section
            id="section-all"
            className="relative z-10 bg-[#0a0a0a] px-4 sm:px-6 lg:px-12 py-6 border-t border-white/5"
          >
            <div className="max-w-[1800px] mx-auto">
              <SectionHeader
                title="All Movies"
                description="Sorted by latest upload"
                icon={Film}
                accent="from-purple-500 to-red-500"
                count={movies.length}
                onViewAll={movies.length > allPreview.length ? () => setBrowseModal({ title: "All Movies", movies }) : undefined}
              />

              {/* Genre filter inline */}
              <div className="mt-2 flex items-center justify-between sm:hidden">
                <button
                  onClick={() => setShowAllGenres((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 text-xs font-semibold"
                >
                  {showAllGenres ? "Hide Genres" : "Show Genres"}
                </button>
                {selectedGenre !== "All" && (
                  <button
                    onClick={() => setSelectedGenre("All")}
                    className="text-[11px] text-orange-400 font-semibold"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className={`mt-3 flex flex-wrap gap-1.5 ${showAllGenres || selectedGenre !== "All" ? "flex" : "hidden sm:flex"}`}>
                {allGenres.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => setSelectedGenre(genre)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      selectedGenre === genre
                        ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-lg shadow-red-900/30"
                        : "bg-white/5 text-white/50 hover:text-white hover:bg-white/10 border border-white/5"
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-10 gap-2.5 md:gap-3 mt-3">
                {allPreview.map((movie, index) => (
                  <LazyRender key={movie.id}>
                    {isMobile ? (
                      <MobileMovieCard movie={movie} onClick={setSelectedMovie} />
                    ) : (
                      <MovieCard movie={movie} onClick={setSelectedMovie} index={index} />
                    )}
                  </LazyRender>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* My List Section */}
        {activeTab === "mylist" && !isFiltering && (
          <section
            id="section-mylist"
            className="relative min-h-screen pt-24 px-4 sm:px-6 lg:px-12 pb-16"
          >
            <div className="max-w-[1800px] mx-auto">
              <SectionHeader
                title="My List"
                description="Daftar film yang ingin kamu tonton nanti"
                icon={Bookmark}
                accent="from-orange-500 to-amber-500"
                count={myListMovies.length}
              />
              {myListMovies.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 md:gap-3 mt-4">
                  {myListMovies.map((movie, index) => (
                    <MovieCard
                      key={movie.id}
                      movie={movie}
                      onClick={setSelectedMovie}
                      index={index}
                      onRemove={() => userData.removeFromMyList(movie.id)}
                      removeLabel="Hapus dari My List"
                    />
                  ))}
                </div>
              ) : (
                <CollectionEmpty
                  icon={Bookmark}
                  title="My List masih kosong"
                  description="Tambahkan film dengan menekan tombol + pada poster atau dari halaman detail."
                  cta="Jelajahi Film"
                  onCta={() => setActiveTab("home")}
                />
              )}
            </div>
          </section>
        )}

        {/* Favorites Section */}
        {activeTab === "favorites" && !isFiltering && (
          <section
            id="section-favorites"
            className="relative min-h-screen pt-24 px-4 sm:px-6 lg:px-12 pb-16"
          >
            <div className="max-w-[1800px] mx-auto">
              <SectionHeader
                title="Favorites"
                description="Your favorite movies"
                icon={Heart}
                accent="from-pink-500 to-red-500"
                count={favoriteMovies.length}
              />
              {favoriteMovies.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 md:gap-3 mt-4">
                  {favoriteMovies.map((movie, index) => (
                    <MovieCard
                      key={movie.id}
                      movie={movie}
                      onClick={setSelectedMovie}
                      index={index}
                      onRemove={() => userData.removeFavorite(movie.id)}
                      removeLabel="Remove from Favorites"
                    />
                  ))}
                </div>
              ) : (
                <CollectionEmpty
                  icon={Heart}
                  title="No favorites yet"
                  description="Tap the heart icon on a poster to save your favorite movies here."
                  cta="Find Favorites"
                  onCta={() => setActiveTab("home")}
                />
              )}
            </div>
          </section>
        )}

        {/* History Section */}
        {activeTab === "history" && !isFiltering && (
          <section
            id="section-history"
            className="relative min-h-screen pt-24 px-4 sm:px-6 lg:px-12 pb-16"
          >
            <div className="max-w-[1800px] mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
                <SectionHeader
                  title="Watch History"
                  description="Continue from where you left off"
                  icon={History}
                  accent="from-purple-500 to-indigo-500"
                  count={historyMovies.length}
                />
              </div>
              {historyMovies.length > 0 && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => userData.clearHistory()}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-red-600/20 text-white/70 hover:text-red-300 text-sm transition-all border border-white/10 hover:border-red-500/30"
                  >
                    <Trash2 className="w-4 h-4" />
                    Bersihkan riwayat
                  </button>
                </div>
              )}
              {historyMovies.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 md:gap-3 mt-4">
                  {historyMovies.map(({ movie, entry }, index) => (
                    <div key={movie.id} className="flex flex-col gap-1.5">
                      <MovieCard
                        movie={movie}
                        onClick={setSelectedMovie}
                        index={index}
                        progress={entry.progress}
                        onRemove={() => userData.removeHistory(movie.id)}
                        removeLabel="Remove from History"
                      />
                      <p className="text-[10px] text-white/40 px-1">
                        {formatRelativeTime(entry.watchedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <CollectionEmpty
                  icon={History}
                  title="Belum ada riwayat"
                  description="Mulai tonton film favoritmu dan riwayatnya akan muncul di sini."
                  cta="Mulai Menonton"
                  onCta={() => setActiveTab("home")}
                />
              )}
            </div>
          </section>
        )}

        {/* Featured Content Carousel (paling bawah sebelum footer) - Desktop Only */}
        {!isFiltering && !isPersonalTab && !isMobile && (
          <>
            <FeaturedCarousel movies={movies} onSelectMovie={setSelectedMovie} />
            <TopTenCarousel movies={movies} onSelectMovie={setSelectedMovie} />
          </>
        )}

        {/* Footer */}
        <footer className="relative z-10 bg-[#0a0a0a] border-t border-white/5 mt-10 px-4 sm:px-6 lg:px-12 pb-10">
          <div className="max-w-[1800px] mx-auto">
            {/* Top row: Logo (left) and Copyright (right) */}
            <div className="flex items-center justify-between py-8">
              <div className="flex items-center gap-3">
                <img
                  src={BRAND_LOGO_URL}
                  alt={BRAND_NAME}
                  className="h-6 w-auto object-contain"
                  draggable={false}
                />
              </div>
              <div className="text-right">
                <p className="text-[10px] md:text-xs text-white/30 font-medium">
                  © 2026 {BRAND_NAME}. All rights reserved.
                </p>
                <button
                  onClick={openAdminRoute}
                  className="text-[9px] text-white/10 hover:text-white/30 mt-1 transition-colors"
                >
                  Admin
                </button>
              </div>
            </div>

            {/* Bottom block: Disclaimer (Centered) */}
            <div className="border-t border-white/5 pt-8">
              <p className="text-[10px] md:text-xs text-white/20 text-center max-w-4xl mx-auto leading-relaxed">
                {BRAND_NAME} does not host, store, or distribute any media files on our servers. 
                All content is automatically retrieved from third-party providers available on the internet. 
                {BRAND_NAME} functions solely as an index or intermediary for accessing such content.
              </p>
            </div>
          </div>
        </footer>

        {/* Movie Modal */}
        <AnimatePresence>
          {selectedMovie && (
            <MovieModal
              movie={selectedMovie}
              onClose={() => setSelectedMovie(null)}
              onSwitchMovie={setSelectedMovie}
              onWatch={openStream}
            />
          )}
        </AnimatePresence>

        {/* Full-page Browse view with pagination (performance-friendly) */}
        <AnimatePresence>
          {browseModal && (
            <div className="fixed inset-0 z-50 bg-[#0a0a0a] overflow-y-auto">
              <MoviePagerPage
                title={browseModal.title}
                movies={browseModal.movies}
                onClose={() => setBrowseModal(null)}
                onSelectMovie={(m) => {
                  setSelectedMovie(m);
                }}
                isMobile={isMobile}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Global toast notifications */}
        <AuthModal />
        <ToastStack />
      </div>
    </div>
  );
}

function MoviePagerPage({
  title,
  movies,
  onClose,
  onSelectMovie,
  isMobile,
}: {
  title: string;
  movies: Movie[];
  onClose: () => void;
  onSelectMovie: (m: Movie) => void;
  isMobile: boolean;
}) {
  const [page, setPage] = useState(1);
  const perPage = isMobile ? 12 : 40;
  const totalPages = Math.max(1, Math.ceil(movies.length / perPage));
  const pageItems = useMemo(
    () => movies.slice((page - 1) * perPage, page * perPage),
    [movies, page]
  );

  useEffect(() => {
    if (page > totalPages) setPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page, totalPages]);

  const visiblePages = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="relative min-h-screen bg-[#0a0a0a] pt-24 px-4 sm:px-6 lg:px-12 pb-16 z-[60]"
    >
      <div className="max-w-[1800px] mx-auto">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
          <div>
            <h1 className="text-2xl md:text-4xl font-black text-white mb-2">{title}</h1>
            <p className="text-xs text-white/50">{movies.length} titles found</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-colors text-sm font-semibold"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-10 gap-2.5 md:gap-3 mb-10">
          {pageItems.map((movie, idx) =>
            isMobile ? (
              <MobileMovieCard key={movie.id} movie={movie} onClick={onSelectMovie} />
            ) : (
              <MovieCard key={movie.id} movie={movie} onClick={onSelectMovie} index={idx} />
            )
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/70 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {page > 3 && (
              <button
                onClick={() => setPage(1)}
                className="px-3 py-1.5 rounded-lg text-sm bg-white/5 border border-white/10 text-white/70"
              >
                1
              </button>
            )}
            {page > 4 && <span className="text-white/30">...</span>}
            {visiblePages.map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  p === page
                    ? "bg-red-600/25 text-red-300 border-red-500/40"
                    : "bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
            {page < totalPages - 3 && <span className="text-white/30">...</span>}
            {page < totalPages - 2 && (
              <button
                onClick={() => setPage(totalPages)}
                className="px-3 py-1.5 rounded-lg text-sm bg-white/5 border border-white/10 text-white/70"
              >
                {totalPages}
              </button>
            )}
            <button
              disabled={page === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/70 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </motion.section>
  );
}

// Featured Carousel Component (seperti referensi gambar IDLIX)
function FeaturedCarousel({
  movies,
  onSelectMovie,
}: {
  movies: Movie[];
  onSelectMovie: (m: Movie) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Ambil 8 film trending teratas untuk di-highlight
  const featured = useMemo(() => movies.filter((m) => m.isTrending).slice(0, 8), [movies]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -800 : 800;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  if (featured.length === 0) return null;

  return (
    <div className="relative w-full z-10 bg-[#0a0a0a] py-8 border-t border-white/5">
      {/* Section title */}
      <div className="px-4 sm:px-6 lg:px-12 mb-4 flex items-center gap-2">
        <div className="w-5 h-5 rounded-md bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-sm shrink-0">
          <Flame className="w-2.5 h-2.5 text-white" />
        </div>
        <h2 className="text-sm md:text-base font-black text-white leading-none">Rekomendasi Untukmu</h2>
      </div>

      {/* Navigation Arrows */}
      <div className="hidden md:block absolute left-2 top-1/2 z-20">
        <button
          onClick={() => scroll("left")}
          className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 flex items-center justify-center text-white/70 hover:text-white border border-white/10 transition-all"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>
      <div className="hidden md:block absolute right-2 top-1/2 z-20">
        <button
          onClick={() => scroll("right")}
          className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 flex items-center justify-center text-white/70 hover:text-white border border-white/10 transition-all"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Scroll container — full width edge-to-edge */}
      <div
        ref={scrollRef}
        className="flex overflow-x-auto gap-4 pb-2 snap-x snap-mandatory px-4 sm:px-6 lg:px-12"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {featured.map((movie) => (
          <div
            key={movie.id}
            className="relative flex-shrink-0 w-[85vw] sm:w-[80vw] md:w-[65vw] lg:w-[50vw] xl:w-[45vw] h-[220px] sm:h-[280px] md:h-[320px] rounded-2xl overflow-hidden snap-start group border border-white/5 bg-[#111]"
          >
            {/* Backdrop Background */}
            <div className="absolute inset-0">
              <img
                src={movie.backdrop}
                alt={movie.title}
                className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/90 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />
            </div>

            {/* Inner Content */}
            <div className="relative h-full flex items-center p-5 sm:p-8 gap-5 sm:gap-8">
              {/* Left: Poster */}
              <div className="hidden sm:block shrink-0 w-36 md:w-44 aspect-[2/3] rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.8)] border border-white/10 group-hover:-translate-y-1.5 transition-transform duration-300">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>

              {/* Right: Info — fixed layout, Watch Now always anchored at bottom */}
              <div className="flex-1 flex flex-col justify-between min-w-0 h-full py-1 overflow-hidden">
                {/* Top: studio + title + meta */}
                <div className="min-w-0 overflow-hidden">
                  {movie.studio && (
                    <span className="block text-[9px] font-bold uppercase tracking-widest text-white/40 mb-1 truncate">
                      {movie.studio}
                    </span>
                  )}

                  <h2
                    className="notranslate font-black text-white leading-tight tracking-tight line-clamp-1 mb-2"
                    translate="no"
                    style={{ fontSize: "clamp(0.95rem, 3vw, 1.65rem)" }}
                  >
                    {movie.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold mb-2">
                    <span className="flex items-center gap-1 text-yellow-500">
                      <Star className="w-3 h-3 fill-current" />
                      {movie.rating}
                    </span>
                    <span className="text-white/55">{movie.duration}</span>
                    <span className="px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 text-[10px]">
                      Trending
                    </span>
                  </div>

                  <p className="text-xs text-white/45 line-clamp-2 leading-relaxed max-w-md drop-shadow-md">
                    {movie.synopsis}
                  </p>
                </div>

                {/* Bottom: buttons — always at bottom, never pushed */}
                <div className="flex items-center gap-2 mt-3 shrink-0">
                  <button
                    onClick={() => onSelectMovie(movie)}
                    className="flex items-center gap-2 px-5 py-2 bg-[#e50914] hover:bg-[#f40612] text-white rounded-lg font-bold text-sm w-fit transition-colors shadow-lg shadow-red-900/40"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Watch Now
                  </button>
                  <button
                    onClick={() => onSelectMovie(movie)}
                    className="sm:hidden flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 text-white"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopTenCarousel({
  movies,
  onSelectMovie,
}: {
  movies: Movie[];
  onSelectMovie: (m: Movie) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const topTen = useMemo(
    () => [...movies].sort((a, b) => Number(b.rating) - Number(a.rating)).slice(0, 10),
    [movies]
  );

  const scroll = (direction: "left" | "right") => {
    scrollRef.current?.scrollBy({
      left: direction === "left" ? -520 : 520,
      behavior: "smooth",
    });
  };

  return (
    <section className="relative z-10 bg-[#0a0a0a] py-8 border-t border-white/5">
      <div className="px-4 sm:px-6 lg:px-12 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-red-600 to-orange-500 flex items-center justify-center">
            <Flame className="w-2.5 h-2.5 text-white" />
          </div>
          <h2 className="text-sm md:text-base font-black text-white">Top 10</h2>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center border border-white/10"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center border border-white/10"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="px-4 sm:px-6 lg:px-12 flex gap-4 overflow-x-auto custom-scroll snap-x snap-mandatory pb-2"
      >
        {topTen.map((movie, index) => {
          const rank = index + 1;
          const topThree = rank <= 3;
          return (
            <button
              key={movie.id}
              onClick={() => onSelectMovie(movie)}
              className="relative shrink-0 w-36 md:w-40 snap-start text-left group"
            >
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#151515] border border-white/5 group-hover:border-red-500/30 transition-colors">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    const img = e.currentTarget;
                    img.src = FALLBACK_POSTER_URL;
                    img.className = "w-full h-full object-contain p-8 opacity-40 bg-[#111]";
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 to-transparent" />
                <span
                  className={`absolute left-2 bottom-1 text-5xl md:text-6xl font-black leading-none tracking-tighter opacity-90 drop-shadow-[0_4px_10px_rgba(0,0,0,.9)] ${
                    topThree ? "text-red-600" : "text-white/55"
                  }`}
                >
                  {rank}
                </span>
              </div>
              <p className="notranslate mt-2 text-xs font-semibold text-white line-clamp-2 pr-1" translate="no">
                {movie.title}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// Reusable section header for full-screen sections
function SectionHeader({
  eyebrow: _eyebrow,
  title,
  description,
  icon: Icon,
  accent,
  count,
  onViewAll,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  icon: React.ElementType;
  accent: string;
  count: number;
  onViewAll?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mb-2">
      <div className="min-w-0 flex-1">
        {/* Title with icon inline (compact, single line) */}
        <div className="flex items-center gap-2">
          <div
            className={`w-5 h-5 rounded-md bg-gradient-to-br ${accent} flex items-center justify-center shadow-sm shrink-0`}
          >
            <Icon className="w-2.5 h-2.5 text-white" />
          </div>
          <h2 className="text-sm md:text-base font-black text-white leading-none truncate">
            {title}
          </h2>
          <span className="text-[9px] text-white/35 font-medium shrink-0">
            {count}
          </span>
        </div>
        {description && (
          <p className="text-[9px] md:text-[10px] text-white/30 mt-0.5 truncate leading-tight">
            {description}
          </p>
        )}
      </div>
      {onViewAll && (
        <button
          onClick={onViewAll}
          className="shrink-0 self-center px-2.5 py-1 rounded-lg text-[10px] md:text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-white/65 hover:text-white transition-colors"
        >
          View More
        </button>
      )}
    </div>
  );
}

// Reusable section block (for filter results)
function SectionBlock({
  title,
  count,
  showFilters,
  setShowFilters,
  selectedGenre,
  setSelectedGenre,
  onReset,
  hasReset,
}: {
  title: string;
  count: number;
  showFilters: boolean;
  setShowFilters: (v: boolean) => void;
  selectedGenre: string;
  setSelectedGenre: (g: string) => void;
  onReset: () => void;
  hasReset: boolean;
}) {
  return (
    <div className="max-w-[1800px] mx-auto mb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl md:text-3xl font-black text-white">{title}</h2>
          <span className="px-2 py-0.5 rounded-md bg-white/5 text-white/40 text-xs font-medium">
            {count} hasil
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
              showFilters
                ? "bg-red-600/20 text-red-400 border-red-600/30"
                : "bg-white/5 text-white/60 border-white/10 hover:text-white"
            }`}
          >
            <Filter className="w-4 h-4" />
            Filter Genre
          </button>
          {hasReset && (
            <button
              onClick={onReset}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-all"
            >
              <X className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mt-4"
          >
            <div className="flex flex-wrap gap-2 pb-2">
              {allGenres.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    selectedGenre === genre
                      ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-lg shadow-red-900/30"
                      : "bg-white/5 text-white/50 hover:text-white hover:bg-white/10 border border-white/5"
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
        <Search className="w-8 h-8 text-white/20" />
      </div>
      <h3 className="text-lg font-bold text-white/60 mb-2">Tidak ada hasil</h3>
      <p className="text-sm text-white/30">Coba kata kunci atau filter lainnya</p>
    </div>
  );
}
