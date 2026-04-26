import { useEffect, useMemo, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  X,
  Star,
  Play,
  MessageCircle,
  Send,
  Sparkles,
  Heart,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Movie } from "../data/movies";
import { movies as allMovies } from "../data/movies";
import { useUserData } from "../hooks/useUserData";

interface Props {
  movie: Movie;
  onClose: () => void;
  onSwitchMovie: (m: Movie) => void;
}

function formatRelative(at: number) {
  const diff = Date.now() - at;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  return `${d}d ago`;
}

/** Convert any YouTube URL to embed URL with safe params */
function toEmbedUrl(raw: string) {
  if (!raw) return raw;
  try {
    let id = "";
    if (raw.includes("youtu.be/")) {
      id = raw.split("youtu.be/")[1].split(/[?&]/)[0];
    } else if (raw.includes("watch?v=")) {
      id = raw.split("watch?v=")[1].split(/[?&]/)[0];
    } else if (raw.includes("/embed/")) {
      id = raw.split("/embed/")[1].split(/[?&]/)[0];
    } else {
      return raw;
    }
    return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
  } catch {
    return raw;
  }
}

export default function StreamingPage({ movie, onClose, onSwitchMovie }: Props) {
  const {
    isFavorite,
    isInMyList,
    toggleFavorite,
    toggleMyList,
    addHistory,
    favorites,
    myList,
    history,
    user,
    openAuth,
  } = useUserData();
  const fav = isFavorite(movie.id);
  const inList = isInMyList(movie.id);

  const [displayName, setDisplayName] = useState(
    () => user?.name || localStorage.getItem("vinet-display-name") || "Guest"
  );
  const [commentInput, setCommentInput] = useState("");
  const [comments, setComments] = useState<
    { id: number; name: string; text: string; at: number }[]
  >(() => {
    try {
      return JSON.parse(localStorage.getItem(`vinet-comments-${movie.id}`) || "[]");
    } catch {
      return [];
    }
  });
  const [activeEpisode, setActiveEpisode] = useState(0);
  const [activeSeason, setActiveSeason] = useState(0);
  const recoRef = useRef<HTMLDivElement>(null);

  const episodes = useMemo(() => {
    if (movie.seasons && movie.seasons.length > 0) {
      return movie.seasons[activeSeason]?.episodes || movie.seasons[0].episodes;
    }
    return movie.episodes || [];
  }, [movie, activeSeason]);

  // Pick stream URL: episode for TV, streamUrl or embedUrl for movie
  const streamUrl = useMemo(() => {
    if (movie.kind === "tv" && episodes.length > 0) {
      return toEmbedUrl(episodes[activeEpisode]?.url || episodes[0].url);
    }
    return toEmbedUrl(movie.streamUrl || movie.embedUrl);
  }, [movie, activeEpisode, episodes]);

  useEffect(() => {
    setDisplayName(user?.name || localStorage.getItem("vinet-display-name") || "Guest");
  }, [user]);

  useEffect(() => {
    setActiveEpisode(0);
  }, [activeSeason, movie.id]);

  useEffect(() => {
    addHistory(movie, 0.05);
    const interval = setInterval(() => {
      addHistory(movie, Math.min(0.05 + Math.random() * 0.5, 0.95));
    }, 30000);
    return () => {
      clearInterval(interval);
    };
  }, [movie, addHistory]);

  useEffect(() => {
    localStorage.setItem("vinet-display-name", displayName || "Guest");
  }, [displayName]);

  useEffect(() => {
    localStorage.setItem(`vinet-comments-${movie.id}`, JSON.stringify(comments));
  }, [movie.id, comments]);

  const submitComment = () => {
    const text = commentInput.trim();
    if (!text) return;
    setComments((prev) =>
      [
        { id: Date.now(), name: displayName.trim() || "Guest", text, at: Date.now() },
        ...prev,
      ].slice(0, 50)
    );
    setCommentInput("");
  };

  /** AI Smart recommendations: weighted by genres of current movie + favorites + mylist + history */
  const smartRecommendations = useMemo(() => {
    const genreScore = new Map<string, number>();
    const studioScore = new Map<string, number>();

    const learn = (m?: Movie, weight = 1) => {
      if (!m) return;
      m.genres.forEach((g) => genreScore.set(g, (genreScore.get(g) || 0) + weight));
      if (m.studio) studioScore.set(m.studio, (studioScore.get(m.studio) || 0) + weight * 0.5);
    };

    learn(movie, 4);
    favorites.forEach((id) => learn(allMovies.find((m) => m.id === id), 4));
    myList.forEach((id) => learn(allMovies.find((m) => m.id === id), 2));
    history.forEach((h) => learn(allMovies.find((m) => m.id === h.movieId), 1));

    return allMovies
      .filter((m) => m.id !== movie.id)
      .map((m) => {
        const g = m.genres.reduce((sum, x) => sum + (genreScore.get(x) || 0), 0);
        const s = m.studio ? studioScore.get(m.studio) || 0 : 0;
        const trendBoost = m.isTrending ? 1.5 : 0;
        return { movie: m, score: g + s + trendBoost };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.movie);
  }, [movie, favorites, myList, history]);

  const scrollReco = (dir: "left" | "right") => {
    recoRef.current?.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  };

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden"
    >
      {/* Sticky top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-semibold"
        >
          <ChevronLeft className="w-5 h-5" />
          Back
        </button>
        <p className="text-xs text-white/40 uppercase tracking-widest">
          Now Streaming · {movie.kind === "tv" ? "TV Series" : "Movie"}
        </p>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* PLAYER — full width edge-to-edge */}
      <div className="relative w-full bg-black aspect-video sm:aspect-video max-h-[80vh]">
        <iframe
          src={streamUrl}
          title={movie.title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>

      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 py-6 space-y-8">
        {/* Title bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1
              className="notranslate text-xl md:text-3xl font-black text-white"
              translate="no"
            >
              {movie.title}
        {movie.kind === "tv" && episodes.length > 0 && (
                <span className="text-white/40 text-sm ml-2 font-medium">
                  · Episode {episodes[activeEpisode].number}
                </span>
              )}
            </h1>
            <div className="flex items-center gap-3 text-xs text-white/50 mt-2">
              <span className="flex items-center gap-1 text-yellow-400">
                <Star className="w-3 h-3 fill-yellow-400" />
                {movie.rating}
              </span>
              <span>{movie.year}</span>
              <span>{movie.duration}</span>
              {movie.studio && <span className="hidden sm:inline">· {movie.studio}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleFavorite(movie)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border ${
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
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border ${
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
          </div>
        </div>

        {/* Synopsis */}
        <p className="text-white/55 text-sm leading-relaxed max-w-3xl">
          {movie.synopsis}
        </p>

        {/* Episode list (TV only) */}
        {movie.kind === "tv" && episodes.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Play className="w-3.5 h-3.5" />
                Episodes
              </h3>
              {movie.seasons && movie.seasons.length > 0 && (
                <div className="flex gap-2 overflow-x-auto custom-scroll">
                  {movie.seasons.map((season, idx) => (
                    <button
                      key={season.number}
                      onClick={() => setActiveSeason(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 ${
                        idx === activeSeason
                          ? "bg-red-600/25 text-red-300 border-red-500/40"
                          : "bg-white/5 text-white/60 border-white/10"
                      }`}
                    >
                      {season.title || `Season ${season.number}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {episodes.map((ep, idx) => {
                const active = idx === activeEpisode;
                return (
                  <button
                    key={ep.number}
                    onClick={() => setActiveEpisode(idx)}
                    className={`group relative aspect-video rounded-lg overflow-hidden border transition-all ${
                      active
                        ? "border-red-500 ring-2 ring-red-500/30"
                        : "border-white/10 hover:border-white/30"
                    }`}
                  >
                    {ep.thumbnail && (
                      <img
                        src={ep.thumbnail}
                        alt={ep.title || `Episode ${ep.number}`}
                        className="absolute inset-0 w-full h-full object-cover opacity-60"
                        loading="lazy"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/85 via-black/30 to-transparent" />
                    <div className="absolute inset-0 flex flex-col justify-between p-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-white/70">
                          EP {ep.number}
                        </span>
                        {active && (
                          <span className="text-[9px] font-bold text-red-300 bg-red-500/20 px-1.5 py-0.5 rounded">
                            NOW
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-white text-left line-clamp-2">
                        {ep.title || `Episode ${ep.number}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* AI Recommendations - below player, before comments */}
        <div className="border-t border-white/5 pt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-400" />
              <h3 className="text-sm font-black text-white">You may also like</h3>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => scrollReco("left")}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollReco("right")}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-[10px] text-white/30 mb-3">
            Smart picks — the more you watch and favorite, the better this gets.
          </p>
          <div
            ref={recoRef}
            className="flex gap-3 overflow-x-auto custom-scroll snap-x snap-mandatory pb-2"
          >
            {smartRecommendations.map((rec) => (
              <button
                key={rec.id}
                onClick={() => onSwitchMovie(rec)}
                className="shrink-0 snap-start w-28 sm:w-32 md:w-36 group text-left"
              >
                <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[#1a1a1a] border border-white/5 group-hover:border-red-500/30 transition-colors">
                  <img
                    src={rec.poster}
                    alt={rec.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="notranslate mt-1.5 text-[11px] font-semibold text-white/85 line-clamp-2" translate="no">
                  {rec.title}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Comments */}
        <div className="border-t border-white/5 pt-6">
          <div className="flex items-center gap-2 mb-3">
            <MessageCircle className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-black text-white">Comments</h3>
            <span className="text-[10px] text-white/30">{comments.length}</span>
          </div>
          {!user && (
            <button
              onClick={openAuth}
              className="mb-3 w-full px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-semibold"
            >
              Sign in to use your account name
            </button>
          )}
          <div className="flex gap-2 mb-3">
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={Boolean(user)}
              className="w-24 h-9 rounded-lg bg-white/5 border border-white/10 px-2 text-xs text-white focus:outline-none focus:border-red-500/40"
              placeholder="Name"
            />
            <input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitComment()}
              className="flex-1 h-9 rounded-lg bg-white/5 border border-white/10 px-3 text-xs text-white focus:outline-none focus:border-red-500/40"
              placeholder="Write a comment..."
            />
            <button
              onClick={submitComment}
              className="w-9 h-9 rounded-lg bg-gradient-to-r from-red-600 to-orange-500 hover:opacity-95 flex items-center justify-center text-white"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto custom-scroll pr-1">
            {comments.length === 0 ? (
              <p className="text-xs text-white/35 py-6 text-center bg-white/[0.03] rounded-xl border border-white/5">
                No comments yet. Be the first.
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-white/[0.035] border border-white/5"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-xs font-bold text-white/80">{c.name}</p>
                    <p className="text-[10px] text-white/25">{formatRelative(c.at)}</p>
                  </div>
                  <p className="text-xs text-white/55 leading-relaxed">{c.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.main>
  );
}
