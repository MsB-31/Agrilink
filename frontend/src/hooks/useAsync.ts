import { useCallback, useEffect, useRef, useState } from "react";

/** Charge des données asynchrones avec états de chargement et d'erreur ; `reload` relance l'appel. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], opts: { pollMs?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    return fnRef.current()
      .then((d) => { setData(d); setError(null); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let alive = true; run().then(() => { if (!alive) return; }); return () => { alive = false; }; }, deps);

  useEffect(() => {
    if (!opts.pollMs) return;
    const t = setInterval(() => run(true), opts.pollMs);
    return () => clearInterval(t);
  }, [opts.pollMs, run]);

  return { data, error, loading, reload: () => run(true), setData };
}

/** Valeur retardée (recherche instantanée sans requête à chaque frappe). */
export function useDebounced<T>(value: T, delay = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}
