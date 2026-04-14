/**
 * Auth redirect helpers: OAuth must return to the same host the user is on
 * (localhost vs preview vs producción). Never use NEXT_PUBLIC_* canonical URLs here.
 */

/**
 * Normaliza ?redirect= a una ruta interna (/ruta), sin otro host.
 * Así un enlace copiado de producción no te saca de localhost tras iniciar sesión.
 */
export function normalizeAppRedirectPath(raw: string | null): string {
  if (raw == null || raw === "") return "/";
  const t = raw.trim();
  if (t === "/") return "/";
  try {
    if (/^https?:\/\//i.test(t)) {
      const u = new URL(t);
      const path = `${u.pathname}${u.search}${u.hash}`;
      return path === "" ? "/" : path;
    }
    if (t.startsWith("//")) {
      const u = new URL(`https:${t}`);
      const path = `${u.pathname}${u.search}${u.hash}`;
      return path === "" ? "/" : path;
    }
  } catch {
    return "/";
  }
  if (!t.startsWith("/")) return "/";
  return t;
}

type OAuthCallbackQuery = {
  redirect?: string;
};

/** URL absoluta del callback de Supabase OAuth (origen = ventana actual).
 *  signupRole ya no se pasa aquí — PKCE reemplaza los query params con ?code=xxx,
 *  así que el rol se guarda en localStorage antes de iniciar el OAuth. */
export function buildOAuthCallbackRedirectTo(query: OAuthCallbackQuery): string {
  if (typeof window === "undefined") {
    throw new Error("buildOAuthCallbackRedirectTo solo debe usarse en el cliente");
  }
  const url = new URL(`${window.location.origin}/auth/callback`);
  const r = query.redirect ? normalizeAppRedirectPath(query.redirect) : "/";
  if (r !== "/") url.searchParams.set("redirect", r);
  return url.toString();
}
