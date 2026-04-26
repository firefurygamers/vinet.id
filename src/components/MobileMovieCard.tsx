/**
 * Ultra-lightweight movie card for mobile.
 * No framer-motion, no hover states, no quick-action buttons.
 * Uses native CSS only. Drastically reduces JS work on low-end devices.
 */
import { Star } from "lucide-react";
import { FALLBACK_POSTER_URL } from "../constants/brand";
import type { Movie } from "../data/movies";

interface Props {
  movie: Movie;
  onClick: (m: Movie) => void;
  progress?: number;
  onRemove?: () => void;
}

export default function MobileMovieCard({ movie, onClick, progress }: Props) {
  return (
    <div
      onClick={() => onClick(movie)}
      className="cursor-pointer select-none"
    >
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[#1a1a1a]">
        <img
          src={movie.poster}
          alt={movie.title}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            img.src = FALLBACK_POSTER_URL;
            img.style.objectFit = "contain";
            img.style.padding = "12px";
            img.style.opacity = "0.22";
            img.style.background = "#0f0f0f";
            img.style.filter = "grayscale(1) contrast(0.95)";
          }}
        />

        {/* Bottom gradient */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 to-transparent" />

        {/* Rating badge */}
        <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-black/70 text-[10px] font-bold text-white">
          <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400" />
          {movie.rating}
        </div>

        {/* Badges */}
        <div className="absolute top-1.5 left-1.5 flex flex-col gap-1">
          {movie.isNew && (
            <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[9px] font-bold uppercase">
              New
            </span>
          )}
          {movie.isTrending && (
            <span className="px-1.5 py-0.5 rounded-md bg-orange-500 text-white text-[9px] font-bold uppercase">
              Trending
            </span>
          )}
        </div>

        {/* Title */}
        <div className="absolute bottom-0 left-0 right-0 p-2">
          <p className="notranslate text-[11px] font-semibold text-white leading-tight line-clamp-2" translate="no">
            {movie.title}
          </p>
          {progress !== undefined && progress > 0 && (
            <div className="mt-1.5 h-0.5 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-red-500"
                style={{ width: `${Math.min(progress * 100, 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
