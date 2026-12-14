/** Client HTTP de l'API AgriLink : jetons JWT, renouvellement automatique, envoi de fichiers. */

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:8000/api";

const ACCESS = "agrilink.access";
const REFRESH = "agrilink.refresh";

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); },
};

export class ApiError extends Error {
  status: number;
  fields: Record<string, string[]>;
  constructor(status: number, message: string, fields: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** Transforme les erreurs DRF (detail, tableaux, erreurs par champ) en message lisible en français. */
function toError(status: number, data: unknown): ApiError {
  if (status === 401) return new ApiError(status, "Identifiants invalides ou session expirée.");
  if (status === 403) return new ApiError(status, "Votre type de compte ne permet pas cette action.");
  if (status === 404) return new ApiError(status, "Élément introuvable.");
  if (status === 429) return new ApiError(status, "Trop de tentatives. Réessayez dans une minute.");
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === "string") return new ApiError(status, obj.detail);
    const fields: Record<string, string[]> = {};
    const lines: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const msgs = Array.isArray(v) ? v.map(String) : [String(v)];
      fields[k] = msgs;
      lines.push(k === "non_field_errors" ? msgs.join(" ") : `${msgs.join(" ")}`);
    }
    if (lines.length) return new ApiError(status, lines.join(" "), fields);
  }
  return new ApiError(status, "Une erreur est survenue. Réessayez.");
}

let refreshing: Promise<boolean> | null = null;
async function refreshAccess(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  refreshing ??= fetch(`${API_URL}/auth/refresh`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh }),
  }).then(async (r) => {
    if (!r.ok) return false;
    tokens.set((await r.json()).access);
    return true;
  }).catch(() => false).finally(() => { refreshing = null; });
  return refreshing;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function qs(params?: Query): string {
  const p = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : "";
}

async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  const isForm = body instanceof FormData;
  if (!isForm && body !== undefined) headers["Content-Type"] = "application/json";
  if (tokens.access) headers.Authorization = `Bearer ${tokens.access}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur. Vérifiez votre connexion.");
  }
  if (res.status === 401 && retry && tokens.refresh && !path.startsWith("/auth/") && (await refreshAccess())) {
    return request<T>(method, path, body, false);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw toError(res.status, data);
  return data as T;
}

export const api = {
  get: <T>(path: string, params?: Query) => request<T>("GET", path + qs(params)),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, form),
};
