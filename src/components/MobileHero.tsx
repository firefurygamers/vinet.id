/**
 * Lightweight mobile hero/billboard — 16:9 aspect ratio.
 * Text content sits BELOW the poster so the image stays clean.
 * No framer-motion, pure CSS transitions.
 */
import { useEffect, useRef, useState } from "react";
import { Play, Star, Info } from "lucide-react";
import type { Movie } from "../data/movies";

interface Props {
  movies: Movie[];
  onPlay: (m: Movie) => void;
}

export default function MobileHero({ movies, onPlay }: Props) {
  const [idx, setIdx] = useState(0);
  const [filled, setFilled] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const DURATION = 10;

  const resetTimer = (newIdx: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setFilled(0);
    setIdx(newIdx);
    let elapsed = 0;
    const interval = 100;
    timerRef.current = setInterval(() => {
      elapsed += interval;
      const pct = (elapsed / (DURATION * 1000)) * 100;
      if (pct >= 100) {
        clearInterval(timerRef.current!);
        setFilled(100);
        setTimeout(() => resetTimer((newIdx + 1) % movies.length), 100);
      } else {
        setFilled(pct);
      }
    }, interval);
  };

  useEffect(() => {
    if (!movies || movies.length <= 1) return;
    resetTimer(0);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movies.length]);

  if (!movies || movies.length === 0) return null;
  const movie = movies[idx];

  return (
    <div className="w-full bg-[#0a0a0a]">
      {/* ========== 16:9 Poster (clean, minimal overlay) ========== */}
      <div className="relative w-full aspect-video">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${movie.backdrop})` }}
        />

        {/* Very subtle bottom fade only — keeps poster visible */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, #0a0a0a 0%, rgba(10,10,10,0.4) 30%, transparent 60%)",
          }}
        />

        {/* Top fade for nav */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to bottom, rgba(10,10,10,0.4) 0%, transparent 20%)",
          }}
        />

        {/* Small badges on poster — top-left corner */}
        <div className="absolute top-2 left-3 flex items-center gap-1.5 z-10">
          {movie.studio && (
            <span className="px-1.5 py-0.5 rounded-md bg-black/55 text-white/85 text-[8px] font-black uppercase tracking-wider backdrop-blur-sm border border-white/10">
              {movie.studio}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded-md bg-yellow-500/15 text-yellow-300 text-[8px] font-black uppercase border border-yellow-400/20">
            HDR
          </span>
          {movie.isNew && (
            <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[8px] font-black uppercase">
              New
            </span>
          )}
        </div>

        {/* Rating badge — top-right */}
        <div className="absolute top-2 right-3 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm z-10">
          <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400" />
          <span className="text-[10px] font-bold text-white">{movie.rating}</span>
        </div>

        {/* Dots indicator — bottom-center of poster */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 h-5 z-10">
          {movies.map((m, i) => {
            const isActive = i === idx;
            return (
              <button
                key={m.id}
                onClick={() => resetTimer(i)}
                style={{
                  width: isActive ? 32 : 5,
                  height: isActive ? 5 : 5,
                  borderRadius: 9999,
                  position: "relative",
                  overflow: "hidden",
                  background: isActive
                    ? "rgba(255,255,255,0.16)"
                    : "rgba(255,255,255,0.3)",
                  boxShadow: isActive ? "0 0 10px rgba(249,115,22,.32)" : "none",
                  transition: "width 0.4s ease",
                  flexShrink: 0,
                  cursor: "pointer",
                  border: "none",
                  padding: 0,
                }}
              >
                {isActive && (
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      bottom: 0,
                      width: `${filled}%`,
                      background:
                        "linear-gradient(to right, #dc2626, #f97316)",
                      borderRadius: 9999,
                      transition: "width 0.1s linear",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ========== Text content BELOW poster ========== */}
      <div className="px-4 pt-3 pb-4">
        {/* Title */}
        <h1 className="notranslate text-base font-black text-white leading-tight tracking-tight mb-1 line-clamp-1" translate="no">
          {movie.title}
        </h1>

        {/* Meta row */}
        <div className="flex items-center gap-2 text-[10px] text-white/50 mb-3">
          <span>{movie.year}</span>
          <span className="w-0.5 h-0.5 rounded-full bg-white/30" />
          <span>{movie.duration}</span>
          <span className="w-0.5 h-0.5 rounded-full bg-white/30" />
          <span className="flex items-center gap-1 flex-wrap">
            {movie.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="px-1.5 py-0.5 rounded bg-white/8 text-white/50 text-[9px]"
              >
                {g}
              </span>
            ))}
          </span>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPlay(movie)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-gradient-to-r from-red-600 via-red-500 to-orange-500 text-white rounded-xl font-black text-xs active:scale-95 transition-transform shadow-[0_8px_20px_rgba(220,38,38,.25)] border border-white/10"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Watch Now
          </button>
          <button
            onClick={() => onPlay(movie)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white/8 text-white rounded-xl font-bold text-xs active:scale-95 transition-transform border border-white/10"
          >
            <Info className="w-3.5 h-3.5" />
            Details
          </button>
        </div>
      </div>
    </div>
  );
}
