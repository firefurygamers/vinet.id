import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Film,
  Tv,
  LogOut,
  Search,
  ChevronLeft,
  ChevronRight,
  Image,
  Link as LinkIcon,
} from "lucide-react";
import type { Movie } from "../data/movies";
import { BRAND_LOGO_URL } from "../constants/brand";

const STORAGE_KEY = "vinet-movies-data";

function loadMovies(): Movie[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function saveMovies(movies: Movie[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
}

export default function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [movies, setMovies] = useState<Movie[]>(loadMovies);
  const [editing, setEditing] = useState<Movie | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const block = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === "u") e.preventDefault();
      if (e.ctrlKey && e.key.toLowerCase() === "s") e.preventDefault();
      if (e.key === "F12") e.preventDefault();
    };
    const blockContext = (e: MouseEvent) => e.preventDefault();
    document.addEventListener("keydown", block);
    document.addEventListener("contextmenu", blockContext);
    return () => {
      document.removeEventListener("keydown", block);
      document.removeEventListener("contextmenu", blockContext);
    };
  }, []);

  const filtered = movies.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.studio?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const save = useCallback(() => {
    saveMovies(movies);
  }, [movies]);

  const addMovie = () => {
    const newMovie: Movie = {
      id: Date.now(),
      title: "New Movie",
      year: new Date().getFullYear(),
      releaseDate: new Date().toISOString().split("T")[0],
      rating: "0.0",
      duration: "1h 30m",
      genres: ["Animation"],
      poster: "",
      backdrop: "",
      synopsis: "",
      embedUrl: "",
      kind: "movie",
      isNew: true,
      isTrending: false,
      isHero: false,
      studio: "",
    };
    setMovies([newMovie, ...movies]);
    setEditing(newMovie);
  };

  const updateMovie = (updated: Movie) => {
    setMovies(movies.map((m) => (m.id === updated.id ? updated : m)));
    setEditing(updated);
  };

  const deleteMovie = (id: number) => {
    if (confirm("Delete this movie?")) {
      setMovies(movies.filter((m) => m.id !== id));
      if (editing?.id === id) setEditing(null);
    }
  };

  useEffect(() => {
    save();
  }, [movies, save]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#100808]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_URL}
                alt="VINET"
                className="h-8 w-auto object-contain"
              />
              <div>
                <h1 className="text-lg font-black">Movie Manager</h1>
                <p className="text-[10px] text-white/30">
                  {movies.length} movies • Page {page}/{totalPages}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={addMovie}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 text-white text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                Add Movie
              </button>
              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-sm font-bold border border-white/10"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 py-6">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full h-11 pl-10 pr-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/40"
              placeholder="Search movies..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
          {/* Movie List */}
          <div className="space-y-3">
            {paginated.map((movie) => (
              <div
                key={movie.id}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  editing?.id === movie.id
                    ? "bg-orange-500/10 border-orange-500/30"
                    : "bg-white/5 border-white/10 hover:border-white/20"
                }`}
              >
                <div className="w-12 h-16 rounded-lg overflow-hidden bg-white/[0.035] shrink-0">
                  {movie.poster ? (
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Image className="w-5 h-5 text-white/20" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold truncate">{movie.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-white/40 mt-1">
                    <span>{movie.year}</span>
                    <span className="w-0.5 h-0.5 rounded-full bg-white/30" />
                    <span className="flex items-center gap-1">
                      {movie.kind === "tv" ? (
                        <Tv className="w-3 h-3" />
                      ) : (
                        <Film className="w-3 h-3" />
                      )}
                      {movie.kind === "tv" ? "TV" : "Movie"}
                    </span>
                    {movie.isNew && (
                      <>
                        <span className="w-0.5 h-0.5 rounded-full bg-white/30" />
                        <span className="text-red-400">New</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditing(movie)}
                    className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center"
                  >
                    <Edit className="w-4 h-4 text-white/60" />
                  </button>
                  <button
                    onClick={() => deleteMovie(movie.id)}
                    className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="text-center py-12 text-white/30">
                <Film className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No movies found</p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-white/60">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Edit Panel */}
          {editing && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="sticky top-24"
            >
              <div className="rounded-2xl border border-white/10 bg-[#100808] overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h2 className="text-sm font-black">Edit Movie</h2>
                  <button
                    onClick={() => setEditing(null)}
                    className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto custom-scroll">
                  {/* Poster */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Poster URL
                    </label>
                    <div className="relative">
                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/35" />
                      <input
                        value={editing.poster}
                        onChange={(e) =>
                          updateMovie({ ...editing, poster: e.target.value })
                        }
                        className="w-full h-9 pl-9 pr-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                        placeholder="https://..."
                      />
                    </div>
                    {editing.poster && (
                      <div className="mt-2 w-full aspect-[2/3] rounded-lg overflow-hidden bg-white/[0.035]">
                        <img
                          src={editing.poster}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {/* Backdrop */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Backdrop URL
                    </label>
                    <div className="relative">
                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/35" />
                      <input
                        value={editing.backdrop}
                        onChange={(e) =>
                          updateMovie({ ...editing, backdrop: e.target.value })
                        }
                        className="w-full h-9 pl-9 pr-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                        placeholder="https://..."
                      />
                    </div>
                    {editing.backdrop && (
                      <div className="mt-2 w-full aspect-video rounded-lg overflow-hidden bg-white/[0.035]">
                        <img
                          src={editing.backdrop}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Title
                    </label>
                    <input
                      value={editing.title}
                      onChange={(e) =>
                        updateMovie({ ...editing, title: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                    />
                  </div>

                  {/* Year */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-white/60 mb-2 block">
                        Year
                      </label>
                      <input
                        type="number"
                        value={editing.year}
                        onChange={(e) =>
                          updateMovie({
                            ...editing,
                            year: Number(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-white/60 mb-2 block">
                        Rating
                      </label>
                      <input
                        value={editing.rating}
                        onChange={(e) =>
                          updateMovie({ ...editing, rating: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                      />
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Duration
                    </label>
                    <input
                      value={editing.duration}
                      onChange={(e) =>
                        updateMovie({ ...editing, duration: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                    />
                  </div>

                  {/* Studio */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Studio
                    </label>
                    <input
                      value={editing.studio || ""}
                      onChange={(e) =>
                        updateMovie({ ...editing, studio: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                    />
                  </div>

                  {/* Kind */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Type
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          updateMovie({ ...editing, kind: "movie" })
                        }
                        className={`flex-1 h-9 rounded-lg text-xs font-bold ${
                          editing.kind === "movie"
                            ? "bg-red-600/20 text-red-300 border border-red-500/30"
                            : "bg-white/5 text-white/50 border border-white/10"
                        }`}
                      >
                        Movie
                      </button>
                      <button
                        onClick={() => updateMovie({ ...editing, kind: "tv" })}
                        className={`flex-1 h-9 rounded-lg text-xs font-bold ${
                          editing.kind === "tv"
                            ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                            : "bg-white/5 text-white/50 border border-white/10"
                        }`}
                      >
                        TV Series
                      </button>
                    </div>
                  </div>

                  {/* Genres */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Genres (comma separated)
                    </label>
                    <input
                      value={editing.genres.join(", ")}
                      onChange={(e) =>
                        updateMovie({
                          ...editing,
                          genres: e.target.value
                            .split(",")
                            .map((g) => g.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                    />
                  </div>

                  {/* Synopsis */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Synopsis
                    </label>
                    <textarea
                      value={editing.synopsis}
                      onChange={(e) =>
                        updateMovie({ ...editing, synopsis: e.target.value })
                      }
                      rows={4}
                      className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40 resize-none"
                    />
                  </div>

                  {/* Embed URL */}
                  <div>
                    <label className="text-xs font-bold text-white/60 mb-2 block">
                      Trailer/Stream URL
                    </label>
                    <input
                      value={editing.embedUrl}
                      onChange={(e) =>
                        updateMovie({ ...editing, embedUrl: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-orange-500/40"
                      placeholder="YouTube embed URL"
                    />
                  </div>

                  {/* Flags */}
                  <div className="flex gap-3">
                    <label className="flex items-center gap-2 text-xs text-white/60">
                      <input
                        type="checkbox"
                        checked={editing.isNew}
                        onChange={(e) =>
                          updateMovie({ ...editing, isNew: e.target.checked })
                        }
                        className="rounded border-white/20 bg-white/5"
                      />
                      New
                    </label>
                    <label className="flex items-center gap-2 text-xs text-white/60">
                      <input
                        type="checkbox"
                        checked={editing.isTrending}
                        onChange={(e) =>
                          updateMovie({ ...editing, isTrending: e.target.checked })
                        }
                        className="rounded border-white/20 bg-white/5"
                      />
                      Trending
                    </label>
                    <label className="flex items-center gap-2 text-xs text-white/60">
                      <input
                        type="checkbox"
                        checked={editing.isHero}
                        onChange={(e) =>
                          updateMovie({ ...editing, isHero: e.target.checked })
                        }
                        className="rounded border-white/20 bg-white/5"
                      />
                      Hero
                    </label>
                  </div>

                  {/* TV: Seasons/Episodes */}
                  {editing.kind === "tv" && (
                    <div className="border-t border-white/10 pt-4">
                      <label className="text-xs font-bold text-white/60 mb-2 block">
                        Seasons & Episodes
                      </label>
                      {editing.seasons?.map((season, sIdx) => (
                        <div key={sIdx} className="mb-3 p-3 rounded-lg bg-white/5">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold">
                              Season {season.number}
                            </span>
                            <button
                              onClick={() => {
                                const newSeasons = editing.seasons?.filter(
                                  (_, i) => i !== sIdx
                                );
                                updateMovie({ ...editing, seasons: newSeasons });
                              }}
                              className="text-red-400 hover:text-red-300 text-xs"
                            >
                              Remove
                            </button>
                          </div>
                          {season.episodes.map((ep, eIdx) => (
                            <div key={eIdx} className="flex gap-2 mb-2">
                              <input
                                value={ep.number}
                                onChange={(e) => {
                                  const newSeasons = [...(editing.seasons || [])];
                                  newSeasons[sIdx].episodes[eIdx].number =
                                    Number(e.target.value);
                                  updateMovie({ ...editing, seasons: newSeasons });
                                }}
                                type="number"
                                className="w-12 h-7 px-2 rounded bg-white/5 border border-white/10 text-xs text-white"
                                placeholder="#"
                              />
                              <input
                                value={ep.title || ""}
                                onChange={(e) => {
                                  const newSeasons = [...(editing.seasons || [])];
                                  newSeasons[sIdx].episodes[eIdx].title =
                                    e.target.value;
                                  updateMovie({ ...editing, seasons: newSeasons });
                                }}
                                className="flex-1 h-7 px-2 rounded bg-white/5 border border-white/10 text-xs text-white"
                                placeholder="Episode title"
                              />
                              <input
                                value={ep.url}
                                onChange={(e) => {
                                  const newSeasons = [...(editing.seasons || [])];
                                  newSeasons[sIdx].episodes[eIdx].url =
                                    e.target.value;
                                  updateMovie({ ...editing, seasons: newSeasons });
                                }}
                                className="flex-1 h-7 px-2 rounded bg-white/5 border border-white/10 text-xs text-white"
                                placeholder="Video URL"
                              />
                              <button
                                onClick={() => {
                                  const newSeasons = [...(editing.seasons || [])];
                                  newSeasons[sIdx].episodes.splice(eIdx, 1);
                                  updateMovie({ ...editing, seasons: newSeasons });
                                }}
                                className="w-7 h-7 rounded bg-red-500/10 flex items-center justify-center text-red-400"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={() => {
                              const newSeasons = [...(editing.seasons || [])];
                              if (!newSeasons[sIdx].episodes)
                                newSeasons[sIdx].episodes = [];
                              newSeasons[sIdx].episodes.push({
                                number: newSeasons[sIdx].episodes.length + 1,
                                title: "",
                                url: "",
                              });
                              updateMovie({ ...editing, seasons: newSeasons });
                            }}
                            className="text-xs text-orange-400 hover:text-orange-300"
                          >
                            + Add Episode
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newSeasons = [
                            ...(editing.seasons || []),
                            {
                              number: (editing.seasons?.length || 0) + 1,
                              episodes: [],
                            },
                          ];
                          updateMovie({ ...editing, seasons: newSeasons });
                        }}
                        className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Season
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-white/10">
                  <button
                    onClick={() => {
                      save();
                      setEditing(null);
                    }}
                    className="w-full h-10 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 text-white text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
