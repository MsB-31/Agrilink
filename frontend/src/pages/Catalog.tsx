import { Search } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { ProductCard } from "../components/ProductCard";
import { Empty, ErrorBox, Loading } from "../components/Ui";
import { useAsync, useDebounced } from "../hooks/useAsync";
import { useProductFilters } from "../hooks/useProductFilters";
import { catalogApi } from "../services/endpoints";

const REGIONS = ["Adamaoua", "Centre", "Est", "Extrême-Nord", "Littoral", "Nord", "Nord-Ouest", "Ouest", "Sud", "Sud-Ouest"];
const PAGE_SIZE = 8;

export default function Catalog() {
  const f = useProductFilters();
  const search = useDebounced(f.query);
  const categories = useAsync(() => catalogApi.categories(), []);
  const { data, error, loading, reload } = useAsync(
    () => catalogApi.products({ search, category: f.category, region: f.region, max_price: f.max, page: f.page, page_size: PAGE_SIZE }),
    [search, f.category, f.region, f.max, f.page],
  );
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

  return (
    <Shell>
      <main className="container-page py-10">
        <PageIntro eyebrow="Le marché local" title="Le meilleur de nos récoltes." description="Des produits de saison, directement auprès des agriculteurs du Cameroun." />
        <div className="card mb-7 p-4 sm:p-5">
          <label className="label" htmlFor="q">Quel produit cherchez-vous ?</label>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-3 text-agri-muted" size={18} />
            <input id="q" className="field mt-0 pl-10" placeholder="Tomates, plantains, avocats…" value={f.query} onChange={(e) => f.setQuery(e.target.value)} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="cat">Catégorie</label>
              <select id="cat" className="field" value={f.category} onChange={(e) => f.setCategory(e.target.value)}>
                <option value="">Toutes</option>
                {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reg">Région</label>
              <select id="reg" className="field" value={f.region} onChange={(e) => f.setRegion(e.target.value)}>
                <option value="">Toutes</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="max">Prix maximum (FCFA)</label>
              <input id="max" className="field" type="number" min="0" placeholder="Ex. 5 000" value={f.max} onChange={(e) => f.setMax(e.target.value)} />
            </div>
          </div>
          <button onClick={f.reset} className="mt-3 text-xs font-semibold text-agri-green">Réinitialiser les filtres</button>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-agri-muted">{data ? `${data.count} produit(s) disponible(s)` : " "}</p>
          <span className="text-xs text-agri-muted">Tri : plus récents</span>
        </div>

        {loading && !data && <Loading />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.results.length > 0 && <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{data.results.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        {data && data.results.length === 0 && <Empty title="Aucun produit trouvé" hint="Modifiez vos filtres pour élargir la recherche." />}

        {data && pages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
            <button className="btn-secondary" disabled={f.page <= 1} onClick={() => f.setPage(f.page - 1)}>Précédent</button>
            <span className="text-sm text-agri-muted">Page {f.page} sur {pages}</span>
            <button className="btn-secondary" disabled={f.page >= pages} onClick={() => f.setPage(f.page + 1)}>Suivant</button>
          </nav>
        )}
      </main>
    </Shell>
  );
}
