import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { Empty, ErrorBox, Loading, Notice, ProductImage } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { useCart } from "../hooks/useCart";
import { catalogApi, ordersApi } from "../services/endpoints";
import { money } from "../services/format";

const TITLES = ["Votre panier", "Organisons la livraison.", "Un paiement en toute sécurité."];

function CheckoutLayout({ step, children, action }: { step: 1 | 2 | 3; children: ReactNode; action: ReactNode }) {
  const { items, productsTotal, total, delivery } = useCart();
  const qty = items.reduce((s, i) => s + i.quantity, 0);
  return (
    <Shell>
      <main className="container-page max-w-4xl py-9">
        <PageIntro eyebrow="Votre achat, en toute confiance" title={TITLES[step - 1]} />
        <div className="mb-7 flex gap-2">
          {["Panier", "Livraison", "Paiement"].map((x, i) => (
            <div key={x} className={`flex-1 rounded-xl p-3 text-center text-xs font-semibold ${i + 1 <= step ? "bg-agri-green text-white" : "bg-white text-agri-muted"}`}>{i + 1} · {x}</div>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-[1.2fr_.8fr]">
          <section className="card p-5">{children}</section>
          <aside className="card h-fit p-5">
            <h2 className="font-bold">Votre récapitulatif</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><span>Produits · {qty}</span><strong>{money(productsTotal)}</strong></div>
              <div className="flex justify-between"><span>Transport</span><strong>{delivery.vehicleId ? money(delivery.vehiclePrice) : "À organiser"}</strong></div>
              <div className="flex justify-between"><span>Frais de plateforme</span><strong>0</strong></div>
              <div className="flex justify-between border-t border-agri-line pt-3 text-base"><strong>Total</strong><strong>{money(total)}</strong></div>
            </div>
            <div className="mt-4 rounded-xl bg-agri-light p-3 text-xs leading-5"><ShieldCheck size={17} className="mb-1 text-agri-green" /> Les fonds restent sécurisés jusqu’à votre confirmation de réception.</div>
            <div className="mt-5">{action}</div>
            {step > 1 && <Link to={step === 2 ? "/panier" : "/commande"} className="mt-3 block text-center text-xs text-agri-muted">Retour</Link>}
          </aside>
        </div>
      </main>
    </Shell>
  );
}

function EmptyCart() {
  return <Shell><main className="container-page max-w-4xl py-9"><Empty title="Votre panier est vide" hint="Ajoutez des produits depuis le marché." action={<Link to="/catalogue" className="btn-primary">Parcourir le marché</Link>} /></main></Shell>;
}

export function Cart() {
  const cart = useCart();
  if (!cart.items.length) return <EmptyCart />;
  return (
    <CheckoutLayout step={1} action={<Link to="/commande" className="btn-primary w-full">Continuer vers la livraison</Link>}>
      <p className="muted mb-2">Vendeur : {cart.items[0].farmerName}</p>
      {cart.items.map((i) => (
        <div key={i.productId} className="flex items-center gap-3 border-t border-agri-line py-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg"><ProductImage src={i.image} name={i.name} art="h-9 w-auto" /></div>
          <div className="flex-1">
            <h2 className="font-bold">{i.name}</h2>
            <p className="muted">{i.city} · {money(i.price)} / {i.unit} · minimum {i.minQuantity}</p>
            <div className="mt-2 flex items-center gap-2">
              <button className="btn-secondary !min-h-9 !px-3" aria-label="Moins" onClick={() => cart.setQuantity(i.productId, i.quantity - 1)}>−</button>
              <span className="min-w-10 text-center font-bold">{i.quantity} {i.unit}</span>
              <button className="btn-secondary !min-h-9 !px-3" aria-label="Plus" onClick={() => cart.setQuantity(i.productId, i.quantity + 1)}>+</button>
              <button className="ml-3 text-xs font-semibold text-red-600" onClick={() => cart.remove(i.productId)}>Retirer</button>
            </div>
          </div>
          <strong className="text-sm">{money(i.price * i.quantity)}</strong>
        </div>
      ))}
    </CheckoutLayout>
  );
}

export function Delivery() {
  const cart = useCart();
  const navigate = useNavigate();
  const { data: vehicles, loading } = useAsync(() => catalogApi.vehicles({ page_size: 50 }), []);
  if (!cart.items.length) return <EmptyCart />;
  const d = cart.delivery;
  const valid = d.city.trim() !== "" && d.recipient.trim() !== "";

  return (
    <CheckoutLayout step={2} action={<button disabled={!valid} onClick={() => navigate("/paiement")} className="btn-primary w-full">Continuer vers le paiement</button>}>
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div><label className="label" htmlFor="rec">Nom du destinataire</label><input id="rec" className="field" value={d.recipient} onChange={(e) => cart.setDelivery({ recipient: e.target.value })} required /></div>
        <div><label className="label" htmlFor="tel">Téléphone</label><input id="tel" className="field" inputMode="tel" placeholder="677000000" value={d.phone} onChange={(e) => cart.setDelivery({ phone: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="city">Ville</label><input id="city" className="field" value={d.city} onChange={(e) => cart.setDelivery({ city: e.target.value })} required /></div>
          <div><label className="label" htmlFor="dist">Quartier</label><input id="dist" className="field" value={d.district} onChange={(e) => cart.setDelivery({ district: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="adr">Adresse et repère</label><input id="adr" className="field" placeholder="Près du marché…" value={d.address} onChange={(e) => cart.setDelivery({ address: e.target.value })} /></div>
        <div>
          <label className="label" htmlFor="veh">Transport</label>
          <select id="veh" className="field" value={d.vehicleId ?? ""} disabled={loading}
            onChange={(e) => {
              const v = vehicles?.results.find((x) => x.id === Number(e.target.value));
              cart.setDelivery(v ? { vehicleId: v.id, vehicleLabel: `${v.type_label} · ${v.carrier.full_name}`, vehiclePrice: Number(v.base_price) } : { vehicleId: null, vehicleLabel: "", vehiclePrice: 0 });
            }}>
            <option value="">Je m’organise moi-même (récupération chez l’agriculteur)</option>
            {vehicles?.results.map((v) => <option key={v.id} value={v.id}>{v.type_label} · {v.carrier.full_name} · {v.zone} · {money(v.base_price)}</option>)}
          </select>
          <Link to="/transport" className="mt-2 inline-block text-xs font-semibold text-agri-green">Comparer les transporteurs</Link>
        </div>
      </form>
    </CheckoutLayout>
  );
}

const OPERATORS = [{ label: "MTN Mobile Money", code: "MTN_MOMO" as const }, { label: "Orange Money", code: "ORANGE_MONEY" as const }];

export function Payment() {
  const cart = useCart();
  const navigate = useNavigate();
  const [operator, setOperator] = useState<(typeof OPERATORS)[number]["code"]>("MTN_MOMO");
  const [phone, setPhone] = useState(cart.delivery.phone);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!cart.items.length && !cart.pendingOrderId) return <EmptyCart />;

  const pay = async () => {
    setError(null);
    setBusy(true);
    try {
      let orderId = cart.pendingOrderId;
      if (!orderId) {
        const d = cart.delivery;
        const address = [d.recipient, d.phone, [d.district, d.address].filter(Boolean).join(", ")].filter(Boolean).join(" · ").slice(0, 200);
        const order = await ordersApi.create({
          items: cart.items.map((i) => ({ product: i.productId, quantity: i.quantity })),
          vehicle: d.vehicleId, delivery_city: d.city, delivery_address: address,
        });
        orderId = order.id;
        cart.setPendingOrder(orderId); // en cas de refus du paiement, on réessaie sans recréer la commande
      }
      await ordersApi.pay(orderId, operator, phone);
      cart.clear();
      navigate(`/suivi/${orderId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CheckoutLayout step={3} action={<button disabled={busy || phone.trim().length < 8} onClick={pay} className="btn-primary w-full">{busy ? "Paiement en cours…" : `Simuler le paiement · ${money(cart.total)}`}</button>}>
      <span className="pill">Mode simulation</span>
      <h2 className="mt-3 font-bold">Choisissez votre opérateur</h2>
      <p className="muted mt-1">Aucun argent ne sera débité. Ne saisissez jamais votre code secret Mobile Money sur AgriLink.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {OPERATORS.map((o) => (
          <button key={o.code} onClick={() => setOperator(o.code)} className={`rounded-xl border p-4 text-sm font-semibold ${operator === o.code ? "border-agri-green bg-agri-light text-agri-green" : "border-agri-line"}`}>{o.label}</button>
        ))}
      </div>
      <label className="label mt-5" htmlFor="momo">Numéro Mobile Money</label>
      <input id="momo" className="field" inputMode="tel" placeholder="677000000" value={phone} onChange={(e) => setPhone(e.target.value)} />
      {cart.pendingOrderId && <div className="mt-4"><Notice>Votre commande est enregistrée : relancez simplement le paiement.</Notice></div>}
      {error && <div className="mt-4"><ErrorBox message={error} /></div>}
    </CheckoutLayout>
  );
}

export function CheckoutLoading() { return <Shell><Loading /></Shell>; }
