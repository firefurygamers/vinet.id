import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Movie } from "../data/movies";
import { GOOGLE_CLIENT_ID } from "../constants/brand";
import {
  homeRoute,
  loginRoute,
  navigateToRoute,
  readRouteFromLocation,
} from "../utils/routes";

const FAV_KEY = "vinet-favorites";
const LIST_KEY = "vinet-mylist";
const HISTORY_KEY = "vinet-history";
const USER_KEY = "vinet-user";

export interface AuthUser {
  name: string;
  username?: string;
  email?: string;
  picture?: string;
  provider: "google" | "local";
}

interface LocalUserRecord {
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

export interface HistoryEntry {
  movieId: number;
  watchedAt: number; // timestamp
  progress: number; // 0..1
}

export interface ToastItem {
  id: number;
  msg: string;
  kind: "info" | "success" | "error";
}

interface UserDataContextValue {
  user: AuthUser | null;
  authOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  signUpWithEmail: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<boolean>;
  signInWithEmail: (identifier: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => void;
  favorites: number[];
  myList: number[];
  history: HistoryEntry[];
  isFavorite: (id: number) => boolean;
  isInMyList: (id: number) => boolean;
  toggleFavorite: (movie: Movie) => void;
  toggleMyList: (movie: Movie) => void;
  addHistory: (movie: Movie, progress?: number) => void;
  removeHistory: (id: number) => void;
  clearHistory: () => void;
  removeFavorite: (id: number) => void;
  removeFromMyList: (id: number) => void;
  toast: (msg: string, kind?: "info" | "success" | "error") => void;
  toasts: ToastItem[];
}

const UserDataContext = createContext<UserDataContextValue | null>(null);
const AUTH_USERS_KEY = "vinet-auth-users";

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function UserDataProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<number[]>(() =>
    readJSON<number[]>(FAV_KEY, [])
  );
  const [myList, setMyList] = useState<number[]>(() =>
    readJSON<number[]>(LIST_KEY, [])
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readJSON<HistoryEntry[]>(HISTORY_KEY, [])
  );
  const [user, setUser] = useState<AuthUser | null>(() =>
    readJSON<AuthUser | null>(USER_KEY, null)
  );
  const [authOpen, setAuthOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => writeJSON(FAV_KEY, favorites), [favorites]);
  useEffect(() => writeJSON(LIST_KEY, myList), [myList]);
  useEffect(() => writeJSON(HISTORY_KEY, history), [history]);
  useEffect(() => writeJSON(USER_KEY, user), [user]);

  const toast = useCallback(
    (msg: string, kind: "info" | "success" | "error" = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, msg, kind }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  const isFavorite = useCallback(
    (id: number) => favorites.includes(id),
    [favorites]
  );
  const isInMyList = useCallback((id: number) => myList.includes(id), [myList]);

  const hashPassword = useCallback(async (password: string) => {
    const text = `vinet:${password}`;
    if (crypto?.subtle) {
      const data = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    return btoa(unescape(encodeURIComponent(text)));
  }, []);

  const openAuth = useCallback(() => {
    setAuthOpen(true);
    navigateToRoute(loginRoute());
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    if (readRouteFromLocation().name === "login") {
      navigateToRoute(homeRoute(), { replace: true });
    }
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    toast("Signed out", "info");
  }, [toast]);

  const signUpWithEmail = useCallback(
    async ({ name, username, email, password, confirmPassword }: {
      name: string;
      username: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      const cleanName = name.trim();
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName || !cleanUsername || !cleanEmail || !password) {
        toast("Please fill all required fields", "error");
        return false;
      }
      if (!cleanEmail.endsWith("@gmail.com")) {
        toast("Please use a Gmail address", "error");
        return false;
      }
      if (password.length < 6) {
        toast("Password must be at least 6 characters", "error");
        return false;
      }
      if (password !== confirmPassword) {
        toast("Passwords do not match", "error");
        return false;
      }
      const records = readJSON<LocalUserRecord[]>(AUTH_USERS_KEY, []);
      if (records.some((r) => r.email === cleanEmail || r.username === cleanUsername)) {
        toast("Email or username already exists", "error");
        return false;
      }
      const passwordHash = await hashPassword(password);
      const next: LocalUserRecord = {
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        createdAt: Date.now(),
      };
      writeJSON(AUTH_USERS_KEY, [next, ...records]);
      setUser({
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        provider: "local",
      });
      closeAuth();
      toast(`Welcome, ${cleanName}`, "success");
      return true;
    },
    [closeAuth, hashPassword, toast]
  );

  const signInWithEmail = useCallback(
    async (identifier: string, password: string) => {
      const clean = identifier.trim().toLowerCase();
      const records = readJSON<LocalUserRecord[]>(AUTH_USERS_KEY, []);
      const found = records.find((r) => r.email === clean || r.username === clean);
      if (!found) {
        toast("Account not found", "error");
        return false;
      }
      const passwordHash = await hashPassword(password);
      if (passwordHash !== found.passwordHash) {
        toast("Wrong password", "error");
        return false;
      }
      setUser({
        name: found.name,
        username: found.username,
        email: found.email,
        provider: "local",
      });
      closeAuth();
      toast(`Welcome back, ${found.name}`, "success");
      return true;
    },
    [closeAuth, hashPassword, toast]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!GOOGLE_CLIENT_ID) {
      const name = window.prompt("Enter your Google display name", "Google User");
      if (!name) return;
      const email = window.prompt("Enter your Gmail address (optional)", "") || undefined;
      setUser({ name, email, provider: "local" });
      closeAuth();
      toast("Signed in as guest Google profile", "success");
      return;
    }

    type GoogleCredentialResponse = { credential?: string };
    type GoogleAccounts = {
      id: {
        initialize: (opts: {
          client_id: string;
          callback: (res: GoogleCredentialResponse) => void;
        }) => void;
        prompt: () => void;
      };
    };
    const win = window as Window & { google?: { accounts?: GoogleAccounts } };

    const parseJwt = (token: string): AuthUser => {
      const payload = JSON.parse(atob(token.split(".")[1] || ""));
      return {
        name: payload.name || payload.email || "Google User",
        email: payload.email,
        picture: payload.picture,
        provider: "google",
      };
    };

    await new Promise<void>((resolve, reject) => {
      const run = () => {
        try {
          if (!win.google?.accounts?.id) throw new Error("Google Identity not loaded");
          win.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (res) => {
              if (!res.credential) {
                reject(new Error("Google credential missing"));
                return;
              }
              const nextUser = parseJwt(res.credential);
              setUser(nextUser);
              closeAuth();
              toast(`Signed in as ${nextUser.name}`, "success");
              resolve();
            },
          });
          win.google.accounts.id.prompt();
        } catch (e) {
          reject(e);
        }
      };

      if (win.google?.accounts?.id) {
        run();
        return;
      }
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = run;
      script.onerror = () => reject(new Error("Failed to load Google Identity"));
      document.body.appendChild(script);
    }).catch((err) => {
      toast((err as Error).message || "Google sign-in failed", "error");
    });
  }, [closeAuth, toast]);

  const toggleFavorite = useCallback(
    (movie: Movie) => {
      setFavorites((prev) => {
        if (prev.includes(movie.id)) {
          toast(`Dihapus dari Favorit: ${movie.title}`, "info");
          return prev.filter((x) => x !== movie.id);
        }
        toast(`❤ Ditambahkan ke Favorit: ${movie.title}`, "success");
        return [movie.id, ...prev];
      });
    },
    [toast]
  );

  const toggleMyList = useCallback(
    (movie: Movie) => {
      setMyList((prev) => {
        if (prev.includes(movie.id)) {
          toast(`Dihapus dari My List: ${movie.title}`, "info");
          return prev.filter((x) => x !== movie.id);
        }
        toast(`✓ Ditambahkan ke My List: ${movie.title}`, "success");
        return [movie.id, ...prev];
      });
    },
    [toast]
  );

  const addHistory = useCallback((movie: Movie, progress = 0.05) => {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.movieId !== movie.id);
      const entry: HistoryEntry = {
        movieId: movie.id,
        watchedAt: Date.now(),
        progress,
      };
      // keep latest 50
      return [entry, ...filtered].slice(0, 50);
    });
  }, []);

  const removeHistory = useCallback(
    (id: number) => setHistory((prev) => prev.filter((h) => h.movieId !== id)),
    []
  );
  const clearHistory = useCallback(() => {
    setHistory([]);
    toast("Riwayat tontonan dibersihkan", "info");
  }, [toast]);

  const removeFavorite = useCallback(
    (id: number) => setFavorites((prev) => prev.filter((x) => x !== id)),
    []
  );
  const removeFromMyList = useCallback(
    (id: number) => setMyList((prev) => prev.filter((x) => x !== id)),
    []
  );

  const value = useMemo<UserDataContextValue>(
    () => ({
      favorites,
      user,
      authOpen,
      openAuth,
      closeAuth,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signOut,
      myList,
      history,
      isFavorite,
      isInMyList,
      toggleFavorite,
      toggleMyList,
      addHistory,
      removeHistory,
      clearHistory,
      removeFavorite,
      removeFromMyList,
      toast,
      toasts,
    }),
    [
      favorites,
      user,
      authOpen,
      openAuth,
      closeAuth,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signOut,
      myList,
      history,
      isFavorite,
      isInMyList,
      toggleFavorite,
      toggleMyList,
      addHistory,
      removeHistory,
      clearHistory,
      removeFavorite,
      removeFromMyList,
      toast,
      toasts,
    ]
  );

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error("useUserData must be used inside UserDataProvider");
  return ctx;
}
