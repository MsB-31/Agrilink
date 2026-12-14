import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Shell } from "../components/Layout";
import { ErrorBox, Loading, Notice, ProductImage } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { catalogApi, messagingApi } from "../services/endpoints";
import { money, productImage, toCartItem } from "../services/format";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const cart = useCart();
  const { data: p, error, loading, reload } = useAsync(() => catalogApi.product(id!), [id]);
  const [qty, setQty] = useState(1);
  const [conflict, setConflict] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => { if (p) setQty(Math.min(p.stock, Math.max(p.min_quantity, 5))); }, [p]);

  if (loading) return <Shell><Loading /></Shell>;
  if (error || !p) return <Shell><main className="container-page py-10"><ErrorBox message={error ?? "Produit introuvable."} onRetry={reload} /></main></Shell>;

  const step = Math.max(1, p.min_quantity < 5 ? 1 : 5);
  const available = p.status === "ACTIVE" && p.stock > 0;
  const isBuyer = user?.role === "BUYER";

  const addToCart = () => {
    if (cart.add(toCartItem(p, qty)) === "other_farmer") { setConflict(true); return; }
    navigate("/panier");
  };
  const contact = async () => {
    try { const c = await messagingApi.open({ product: p.id }); navigate(`/messages?c=${c.id}`); }
    catch (e) { setInfo((e as Error).message); }
  };

  return (
    <Shell>
      <main className="container-page py-8">
        <Link to="/catalogue" className="mb-5 inline-flex items-center gap-2 text-sm text-agri-muted"><ArrowLeft size={16} /> Retour au marché</Link>
        <div className="grid gap-7 md:grid-cols-[1.15fr_.85fr]">
          <div>
            <div className="h-80 overflow-hidden rounded-2xl bg-agri-light"><ProductImage src={productImage(p)} name={p.name} art="h-44 w-auto" /></div>
            {p.images.length > 1 && (
              <div className="mt-3 flex gap-2">{p.images.slice(1).map((im) => <img key={im.id} src={im.image} alt={p.name} loading="lazy" className="h-20 w-20 rounded-xl object-cover" />)}</div>
            )}
            <div className="mt-6">
              <h2 className="text-lg font-bold">À savoir avant de commander</h2>
              <p className="mt-2 text-sm leading-6 text-agri-muted">{p.description || `${p.name}, récoltés avec soin à ${p.city}. Produit local disponible en quantité limitée.`}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="pill">Origine : {p.city || p.region}</span>
                <span className="pill">Minimum : {p.min_quantity} {p.unit}</span>
                {p.farmer.is_verified && <span className="pill">Compte vendeur vérifié</span>}
              </div>
            </div>
          </div>
          <aside className="card h-fit p-5">
            <span className="pill">{available ? `Disponible · ${p.stock} ${p.unit}` : "Indisponible"}</span>
            <h1 className="mt-3 text-2xl font-extrabold">{p.name}</h1>
            <p className="mt-1 text-sm text-agri-muted">Vendu par {p.farmer.full_name} · {p.city}{p.farmer.rating ? ` · ★ ${p.farmer.rating}` : ""}</p>
            <p className="mt-5 text-2xl font-bold text-agri-green">{money(p.price)} <span className="text-sm font-normal text-agri-muted">/ {p.unit}</span></p>
            <label className="label mt-6">Quantité ({p.unit})</label>
            <div className="mt-2 flex items-center gap-3">
              <button className="btn-secondary" aria-label="Moins" onClick={() => setQty(Math.max(p.min_quantity, qty - step))}>−</button>
              <span className="min-w-12 text-center font-bold">{qty}</span>
              <button className="btn-secondary" aria-label="Plus" onClick={() => setQty(Math.min(p.stock, qty + step))}>+</button>
            </div>
            <div className="mt-4 flex justify-between border-t border-agri-line pt-4 text-sm"><span>Sous-total</span><strong>{money(qty * Number(p.price))}</strong></div>

            {conflict && (
              <div className="mt-4 space-y-2">
                <Notice>Votre panier contient des produits d’un autre agriculteur. Une commande ne peut concerner qu’un seul agriculteur.</Notice>
                <button className="btn-secondary w-full" onClick={() => { cart.replaceWith(toCartItem(p, qty)); navigate("/panier"); }}>Vider le panier et ajouter ce produit</button>
              </div>
            )}
            {!user && <Link to="/connexion" state={{ from: `/produit/${p.id}` }} className="btn-primary mt-5 w-full">Se connecter pour commander</Link>}
            {user && !isBuyer && <div className="mt-5"><Notice>Seuls les comptes acheteurs peuvent commander.</Notice></div>}
            {isBuyer && <button disabled={!available} onClick={addToCart} className="btn-primary mt-5 w-full">Ajouter au panier</button>}
            {user && user.id !== p.farmer.id && <button onClick={contact} className="btn-secondary mt-2 w-full">Contacter le vendeur</button>}
            {info && <p className="mt-2 text-xs text-red-700" role="alert">{info}</p>}
            <p className="mt-4 text-xs leading-5 text-agri-muted"><ShieldCheck size={14} className="mr-1 inline" /> Le paiement reste sécurisé jusqu’à votre confirmation de réception. Transport non inclus.</p>
          </aside>
        </div>
      </main>
    </Shell>
  );
}
