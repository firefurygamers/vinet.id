export type AppRouteName = "home" | "stream" | "login" | "admin";

export interface AppRoute {
  name: AppRouteName;
  slug?: string;
}

function normalizeHash(hash: string) {
  if (!hash) return "/";
  return hash.startsWith("/") ? hash : `/${hash}`;
}

export function homeRoute() {
  return "#/";
}

export function loginRoute() {
  return "#/login";
}

export function adminRoute() {
  return "#/admin";
}

export function streamRoute(slug: string) {
  return `#/stream/${encodeURIComponent(slug)}`;
}

export function readRouteFromLocation(locationLike = window.location): AppRoute {
  const hash = normalizeHash(locationLike.hash.replace(/^#/, ""));

  if (hash === "/login") return { name: "login" };
  if (hash === "/admin") return { name: "admin" };

  const streamMatch = hash.match(/^\/stream\/([^/?#]+)/);
  if (streamMatch) {
    return {
      name: "stream",
      slug: decodeURIComponent(streamMatch[1]),
    };
  }

  // Backward compatibility for older pathname-based routes.
  const path = locationLike.pathname;
  if (path.endsWith("/login")) return { name: "login" };
  if (path.endsWith("/admin")) return { name: "admin" };

  const legacyStreamMatch = path.match(/\/(?:home|watch|stream)\/([^/?#]+)/);
  if (legacyStreamMatch) {
    return {
      name: "stream",
      slug: decodeURIComponent(legacyStreamMatch[1]),
    };
  }

  return { name: "home" };
}

export function navigateToRoute(route: string, options?: { replace?: boolean }) {
  const nextHash = normalizeHash(route.replace(/^#/, ""));
  const currentHash = normalizeHash(window.location.hash.replace(/^#/, ""));

  if (currentHash === nextHash) {
    window.dispatchEvent(new Event("vinet:routechange"));
    return;
  }

  if (options?.replace) {
    const nextUrl = `${window.location.pathname}${window.location.search}#${nextHash}`;
    window.history.replaceState({}, "", nextUrl);
    window.dispatchEvent(new Event("vinet:routechange"));
    return;
  }

  window.location.hash = nextHash;
}
