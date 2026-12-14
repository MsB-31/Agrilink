import { Link } from "react-router-dom";
import { Bell, Check, ClipboardList, Package, ShieldCheck, Truck, Wallet } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { Empty, ErrorBox, Loading, Metric, ProductImage, VehicleImage } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { catalogApi, ordersApi } from "../services/endpoints";
import { STATUS_LABEL, money, productImage, vehicleImage } from "../services/format";
import type { Order } from "../types";

const OPEN = ["PAID_ESCROW", "ACCEPTED", "IN_TRANSIT", "DELIVERED", "DISPUTED"];

function OrdersPanel({ orders, title }: { orders: Order[]; title: string }) {
  return (
    <section className="card p-5">
      <h2 className="mb-2 font-bold">{title}</h2>
      {orders.length === 0 && <p className="muted py-4">Aucune commande pour le moment.</p>}
      {orders.slice(0, 6).map((o) => (
        <Link key={o.id} to={`/suivi/${o.id}`} className="flex items-center justify-between border-t border-agri-line py-3 hover:bg-agri-paper">
          <div>
            <p className="text-sm font-semibold">{o.reference} · {o.items.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}</p>
            <p className="text-xs text-agri-muted">{o.farmer.full_name} → {o.delivery_city} · {money(o.total)}</p>
          </div>
          <span className="pill whitespace-nowrap">{STATUS_LABEL[o.status]}</span>
        </Link>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const role = user!.role;
  const isFarmer = role === "FARMER";
  const isCarrier = role === "CARRIER";

  const { data, error, loading, reload } = useAsync(async () => {
    const [orders, wallet, products, vehicles] = await Promise.all([
      ordersApi.list({ page_size: 50 }),
      ordersApi.wallet(),
      isFarmer ? catalogApi.products({ mine: 1, page_size: 50 }) : Promise.resolve(null),
      isCarrier ? catalogApi.vehicles({ mine: 1, page_size: 50 }) : Promise.resolve(null),
    ]);
    return { orders: orders.results, wallet, products: products?.results ?? [], vehicles: vehicles?.results ?? [] };
  }, [role]);

  const toggleProduct = async (id: number, status: string) => { await catalogApi.updateProduct(id, { status: status === "ACTIVE" ? "PAUSED" : "ACTIVE" }); reload(); };
  const removeProduct = async (id: number) => { if (confirm("Supprimer cette annonce ?")) { await catalogApi.deleteProduct(id); reload(); } };
  const toggleVehicle = async (id: number, available: boolean) => { await catalogApi.updateVehicle(id, { is_available: !available }); reload(); };
  const removeVehicle = async (id: number) => { if (confirm("Retirer ce véhicule ?")) { await catalogApi.deleteVehicle(id); reload(); } };

  const firstName = user!.full_name.split(" ")[0];
  const orders = data?.orders ?? [];
  const toHandle = orders.filter((o) => (isFarmer ? o.status === "PAID_ESCROW" : isCarrier ? o.status === "ACCEPTED" : false)).length;
  const inProgress = orders.filter((o) => OPEN.includes(o.status)).length;
  const done = orders.filter((o) => o.status === "VALIDATED").length;

  return (
    <Shell>
      <main className="container-page py-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageIntro eyebrow={`Espace ${isFarmer ? "agriculteur" : isCarrier ? "transporteur" : "acheteur"}`} title={`Bonjour ${firstName}.`}
            description={isFarmer ? "Vos récoltes et vos commandes, réunies au même endroit." : isCarrier ? "Vos véhicules, vos trajets et vos revenus." : "Vos achats locaux, réunis au même endroit."} />
          <Link to={isFarmer ? "/publier-produit" : isCarrier ? "/publier-vehicule" : "/catalogue"} className="btn-primary">{isFarmer ? "Publier un produit" : isCarrier ? "Publier un véhicule" : "Parcourir le marché"}</Link>
        </div>

        {loading && !data && <Loading />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && (
          <>
            {user && !user.is_verified && role !== "BUYER" && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Votre compte est en attente de validation par un administrateur.</p>}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {isFarmer ? (
                <>
                  <Metric label="Produits en ligne" value={String(data.products.filter((p) => p.status === "ACTIVE").length)} sub="Annonces actives" icon={Package} />
                  <Metric label="Commandes à accepter" value={String(toHandle)} sub="Réponse attendue" icon={ClipboardList} />
                  <Metric label="Solde disponible" value={data.wallet.released.toLocaleString("fr-FR")} sub="Fonds déjà libérés · FCFA" icon={Wallet} />
                </>
              ) : isCarrier ? (
                <>
                  <Metric label="Véhicules en ligne" value={String(data.vehicles.filter((v) => v.is_available).length)} sub="Disponibles" icon={Truck} />
                  <Metric label="Livraisons à prendre" value={String(toHandle)} sub="Commandes acceptées" icon={Bell} />
                  <Metric label="Gains disponibles" value={data.wallet.released.toLocaleString("fr-FR")} sub="Trajets validés · FCFA" icon={Wallet} />
                </>
              ) : (
                <>
                  <Metric label="Commandes en cours" value={String(inProgress)} sub="Suivi en temps réel" icon={ClipboardList} />
                  <Metric label="Fonds sécurisés" value={data.wallet.pending.toLocaleString("fr-FR")} sub="FCFA conservés jusqu’à réception" icon={ShieldCheck} />
                  <Metric label="Commandes terminées" value={String(done)} sub="Achats reçus et validés" icon={Check} />
                </>
              )}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
              <div className="space-y-6">
                {isFarmer && (
                  <section className="card p-5">
                    <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Mes produits</h2><Link to="/publier-produit" className="text-xs font-semibold text-agri-green">Ajouter</Link></div>
                    {data.products.length === 0 && <Empty title="Aucun produit publié" hint="Ajoutez votre première récolte au marché." />}
                    {data.products.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 border-t border-agri-line py-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg"><ProductImage src={productImage(p)} name={p.name} art="h-8 w-auto" /></div>
                        <div className="flex-1"><p className="text-sm font-semibold">{p.name}</p><p className="text-xs text-agri-muted">{money(p.price)} / {p.unit} · stock {p.stock} · {p.city}</p></div>
                        <span className="pill">{p.status === "ACTIVE" ? "En ligne" : p.status === "PAUSED" ? "En pause" : "Épuisé"}</span>
                        <button className="text-xs font-semibold text-agri-green" onClick={() => toggleProduct(p.id, p.status)}>{p.status === "ACTIVE" ? "Pause" : "Activer"}</button>
                        <button className="text-xs font-semibold text-red-600" onClick={() => removeProduct(p.id)}>Supprimer</button>
                      </div>
                    ))}
                  </section>
                )}
                {isCarrier && (
                  <section className="card p-5">
                    <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Mes véhicules</h2><Link to="/publier-vehicule" className="text-xs font-semibold text-agri-green">Ajouter</Link></div>
                    {data.vehicles.length === 0 && <Empty title="Aucun véhicule publié" hint="Ajoutez votre premier moyen de transport." />}
                    {data.vehicles.map((v) => (
                      <div key={v.id} className="flex items-center gap-3 border-t border-agri-line py-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg"><VehicleImage src={vehicleImage(v)} type={v.type} label={v.type_label} /></div>
                        <div className="flex-1"><p className="text-sm font-semibold">{v.type_label} · {v.capacity_kg} kg</p><p className="text-xs text-agri-muted">{v.zone} · dès {money(v.base_price)}</p></div>
                        <span className="pill">{v.is_available ? "Disponible" : "Indisponible"}</span>
                        <button className="text-xs font-semibold text-agri-green" onClick={() => toggleVehicle(v.id, v.is_available)}>{v.is_available ? "Masquer" : "Rendre dispo"}</button>
                        <button className="text-xs font-semibold text-red-600" onClick={() => removeVehicle(v.id)}>Retirer</button>
                      </div>
                    ))}
                  </section>
                )}
                <OrdersPanel orders={orders} title={isFarmer ? "Commandes reçues" : isCarrier ? "Livraisons" : "Mes commandes"} />
              </div>
              <aside className="card h-fit p-5">
                <h2 className="font-bold">{isFarmer || isCarrier ? "Fonds en attente" : "Besoin d’aide ?"}</h2>
                {isFarmer || isCarrier ? (
                  <>
                    <p className="mt-2 text-2xl font-extrabold">{money(data.wallet.pending)}</p>
                    <p className="mt-1 text-sm text-agri-muted">Libérés après confirmation de réception par l’acheteur.</p>
                    <span className="pill mt-4">Non disponibles</span>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-sm text-agri-muted">Échangez avec le vendeur ou consultez le suivi de votre commande.</p>
                    <Link to="/messages" className="btn-secondary mt-4 w-full">Ouvrir la messagerie</Link>
                  </>
                )}
              </aside>
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}
