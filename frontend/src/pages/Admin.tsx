import { useState } from "react";
import { Package, ShieldCheck, UserRound } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { Empty, ErrorBox, Loading, Metric } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { adminApi } from "../services/endpoints";
import { ROLE_LABEL, money } from "../services/format";

const TABS = ["Comptes", "Annonces", "Litiges"] as const;

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Comptes");
  const [actionError, setActionError] = useState<string | null>(null);
  const stats = useAsync(() => adminApi.stats(), []);
  const users = useAsync(() => adminApi.users({ is_verified: "false", page_size: 50 }), []);
  const products = useAsync(() => adminApi.products({ page_size: 50 }), []);
  const vehicles = useAsync(() => adminApi.vehicles({ page_size: 50 }), []);
  const disputes = useAsync(() => adminApi.disputes({ status: "OPEN", page_size: 50 }), []);

  const act = async (fn: () => Promise<unknown>) => {
    setActionError(null);
    try { await fn(); stats.reload(); users.reload(); products.reload(); vehicles.reload(); disputes.reload(); }
    catch (e) { setActionError((e as Error).message); }
  };
  const unverified = users.data?.results.filter((u) => u.role !== "BUYER") ?? [];

  return (
    <Shell>
      <main className="container-page py-9">
        <PageIntro eyebrow="Administration · accès restreint" title="Un marché de confiance." description="Validez les comptes, modérez les annonces et accompagnez les litiges." />
        {stats.error && <ErrorBox message={stats.error} onRetry={stats.reload} />}
        {stats.data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Comptes à valider" value={String(stats.data.pending_verification)} sub="Dossiers en attente" icon={UserRound} />
              <Metric label="Annonces actives" value={String(stats.data.active_products + stats.data.available_vehicles)} sub={`${stats.data.active_products} produits · ${stats.data.available_vehicles} véhicules`} icon={Package} />
              <Metric label="Litiges ouverts" value={String(stats.data.open_disputes)} sub={`${money(stats.data.volume_in_escrow)} en séquestre`} icon={ShieldCheck} />
            </div>
            <p className="mt-3 text-xs text-agri-muted">Fonds libérés : {money(stats.data.volume_released)} · Commissions : {money(stats.data.commissions)}</p>
          </>
        )}
        <div className="mt-7 flex gap-2 overflow-x-auto">
          {TABS.map((x) => <button key={x} onClick={() => setTab(x)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === x ? "bg-agri-green text-white" : "bg-white text-agri-muted"}`}>{x}</button>)}
        </div>
        {actionError && <div className="mt-3"><ErrorBox message={actionError} /></div>}
        <div className="card mt-4 p-5">
          <h2 className="font-bold">{tab} à traiter</h2>
          {tab === "Comptes" && (users.loading ? <Loading /> : unverified.length === 0 ? <Empty title="Aucun compte en attente" /> : unverified.map((u) => (
            <div key={u.id} className="flex flex-col justify-between gap-3 border-t border-agri-line py-4 sm:flex-row sm:items-center">
              <p className="text-sm font-semibold">{u.full_name} · {ROLE_LABEL[u.role]} · {u.city || u.region || "—"}</p>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => act(() => adminApi.setUser(u.id, { is_active: false }))}>Suspendre</button>
                <button className="btn-primary" onClick={() => act(() => adminApi.setUser(u.id, { is_verified: true }))}>Valider</button>
              </div>
            </div>
          )))}
          {tab === "Annonces" && (
            <>
              {products.data?.results.map((p) => (
                <div key={`p${p.id}`} className="flex flex-col justify-between gap-3 border-t border-agri-line py-4 sm:flex-row sm:items-center">
                  <p className="text-sm font-semibold">{p.name} · {money(p.price)} / {p.unit} · {p.farmer.full_name} <span className="pill ml-2">{p.status === "ACTIVE" ? "En ligne" : "En pause"}</span></p>
                  <button className="btn-secondary" onClick={() => act(() => adminApi.setProduct(p.id, p.status === "ACTIVE" ? "PAUSED" : "ACTIVE"))}>{p.status === "ACTIVE" ? "Mettre en pause" : "Réactiver"}</button>
                </div>
              ))}
              {vehicles.data?.results.map((v) => (
                <div key={`v${v.id}`} className="flex flex-col justify-between gap-3 border-t border-agri-line py-4 sm:flex-row sm:items-center">
                  <p className="text-sm font-semibold">{v.type_label} · {v.capacity_kg} kg · {v.carrier.full_name} <span className="pill ml-2">{v.is_available ? "Disponible" : "Masqué"}</span></p>
                  <button className="btn-secondary" onClick={() => act(() => adminApi.setVehicle(v.id, !v.is_available))}>{v.is_available ? "Masquer" : "Réactiver"}</button>
                </div>
              ))}
            </>
          )}
          {tab === "Litiges" && (disputes.loading ? <Loading /> : (disputes.data?.results.length ?? 0) === 0 ? <Empty title="Aucun litige ouvert" /> : disputes.data!.results.map((d) => (
            <div key={d.id} className="flex flex-col justify-between gap-3 border-t border-agri-line py-4 sm:flex-row sm:items-center">
              <p className="text-sm font-semibold">Litige {d.order_reference} · {d.reason} · {money(d.order_total)} bloqués <span className="block text-xs font-normal text-agri-muted">Ouvert par {d.opened_by_name}</span></p>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => act(() => adminApi.resolve(d.id, "REFUND"))}>Rembourser l’acheteur</button>
                <button className="btn-primary" onClick={() => act(() => adminApi.resolve(d.id, "RELEASE"))}>Libérer les fonds</button>
              </div>
            </div>
          )))}
        </div>
      </main>
    </Shell>
  );
}
