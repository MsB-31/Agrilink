import { useState } from "react";

/** État des filtres du catalogue (recherche, catégorie, région, prix maximum, page). */
export function useProductFilters() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [max, setMax] = useState("");
  const [page, setPage] = useState(1);

  const reset = () => { setQuery(""); setCategory(""); setRegion(""); setMax(""); setPage(1); };
  const wrap = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return { query, category, region, max, page, setPage, reset,
    setQuery: wrap(setQuery), setCategory: wrap(setCategory), setRegion: wrap(setRegion), setMax: wrap(setMax) };
}
