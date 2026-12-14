import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, Star } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { ErrorBox, Loading, Notice } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { messagingApi, ordersApi } from "../services/endpoints";
import { STATUS_LABEL, TIMELINE, dateFr, money } from "../services/format";
import type { Order, OrderStatus } from "../types";

const STEP_INDEX: Partial<Record<OrderStatus, number>> = { PAID_ESCROW: 0, ACCEPTED: 1, IN_TRANSIT: 2, DELIVERED: 3, DISPUTED: 3, VALIDATED: 4 };

function headline(o: Order, isBuyer: boolean) {
  switch (o.status) {
    case "CREATED": return "Votre commande attend son paiement.";
    case "PAID_ESCROW": return isBuyer ? "Paiement reçu, en attente de l’agriculteur." : "Nouvelle commande à accepter.";
    case "ACCEPTED": return "Commande acceptée, préparation en cours.";
    case "IN_TRANSIT": return "Votre commande est en route.";
    case "DELIVERED": return isBuyer ? "Votre commande est arrivée." : "Livraison déclarée, en attente de validation.";
    case "DISPUTED": return "Un litige est en cours d’examen.";
    case "VALIDATED": return "Commande terminée, fonds libérés.";
    default: return "Commande annulée.";
  }
}

export default function Tracking() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: order, error, loading, reload, setData } = useAsync(() => ordersApi.get(id!), [id], { pollMs: 15000 });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  if (loading && !order) return <Shell><Loading /></Shell>;
  if (error || !order) return <Shell><main className="container-page py-10"><ErrorBox message={error ?? "Commande introuvable."} onRetry={reload} /></main></Shell>;

  const isBuyer = user?.id === order.buyer.id;
  const isFarmer = user?.id === order.farmer.id;
  const isCarrier = !!order.carrier && user?.id === order.carrier.id;
  const shipper = order.carrier ? isCarrier : isFarmer; // sans transporteur, l'agriculteur expédie
  const step = STEP_INDEX[order.status] ?? -1;
  const farmerPart = Number(order.products_total) - Number(order.commission);

  const run = async (fn: () => Promise<Order>) => {
    setBusy(true); setActionError(null);
    try { setData(await fn()); } catch (e) { setActionError((e as Error).message); } finally { setBusy(false); }
  };
  const contact = async () => {
    try { const c = await messagingApi.open({ order: order.id }); navigate(`/messages?c=${c.id}`); }
    catch (e) { setActionError((e as Error).message); }
  };
  const sendReview = async () => {
    setBusy(true); setActionError(null);
    try {
      await ordersApi.review(order.id, order.farmer.id, rating, comment);
      if (order.carrier) await ordersApi.review(order.id, order.carrier.id, rating, comment);
      setReviewed(true);
    } catch (e) { setActionError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Shell>
      <main className="container-page max-w-4xl py-9">
        <PageIntro eyebrow={`Commandes / ${order.reference}`} title={headline(order, isBuyer)}
          description={`${order.items.map((i) => `${i.product_name} × ${i.quantity} ${i.unit}`).join(", ")} · ${order.farmer.full_name} → ${order.delivery_city}${order.delivered_at ? ` · Livrée le ${dateFr(order.delivered_at)}` : ""}`} />

        {order.status === "CANCELLED" ? <Notice>Cette commande a été annulée. Si un paiement avait été effectué, il a été remboursé.</Notice> : (
          <div className="card p-5">
            <h2 className="font-bold">Du paiement à la réception</h2>
            <div className="mt-5 grid grid-cols-5 gap-2">
              {TIMELINE.map((x, i) => (
                <div key={x.key}>
                  <div className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i <= step ? "bg-agri-green text-white" : "bg-agri-light text-agri-green"}`}>{i <= step ? <Check size={16} /> : i + 1}</div>
                  <p className="mt-2 text-xs font-semibold">{x.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_.8fr]">
          <section className="card p-5">
            <span className="pill">{STATUS_LABEL[order.status]}</span>

            {isBuyer && order.status === "CREATED" && <><p className="muted mt-3">Cette commande n’est pas encore payée.</p><Link to="/panier" className="btn-secondary mt-4 w-full">Retour au panier</Link><button disabled={busy} className="btn-secondary mt-2 w-full" onClick={() => run(() => ordersApi.cancel(order.id))}>Annuler la commande</button></>}

            {isBuyer && order.status === "DELIVERED" && (
              <>
                <h2 className="mt-3 text-xl font-bold">Tout est bien arrivé ?</h2>
                <p className="muted mt-2">Vérifiez les produits et les quantités avant de confirmer. Votre validation libérera les fonds.</p>
                <ul className="mt-4 space-y-2 text-sm">{order.items.map((i) => <li key={i.id} className="flex gap-2"><Check size={17} className="text-agri-green" />{i.quantity} {i.unit} de {i.product_name} reçus</li>)}</ul>
                <button disabled={busy} className="btn-primary mt-5 w-full" onClick={() => run(() => ordersApi.confirm(order.id))}>Confirmer la réception</button>
                {!problem ? <button className="btn-secondary mt-2 w-full" onClick={() => setProblem(true)}>Signaler un problème</button> : (
                  <div className="mt-3 space-y-2">
                    <label className="label" htmlFor="why">Décrivez le problème</label>
                    <textarea id="why" className="field" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Marchandise abîmée, quantité manquante…" />
                    <button disabled={busy || reason.trim().length < 5} className="btn-primary w-full" onClick={() => run(async () => { await ordersApi.dispute(order.id, reason.trim()); return ordersApi.get(order.id); })}>Envoyer le signalement</button>
                  </div>
                )}
                <p className="mt-3 text-xs text-agri-muted">Sans retour de votre part, les fonds sont libérés automatiquement 72 h après la livraison.</p>
              </>
            )}

            {isFarmer && order.status === "PAID_ESCROW" && (
              <>
                <h2 className="mt-3 text-xl font-bold">Acceptez-vous cette commande ?</h2>
                <p className="muted mt-2">Le paiement est déjà sécurisé sur AgriLink.</p>
                <button disabled={busy} className="btn-primary mt-4 w-full" onClick={() => run(() => ordersApi.accept(order.id, true))}>Accepter la commande</button>
                <button disabled={busy} className="btn-secondary mt-2 w-full" onClick={() => run(() => ordersApi.accept(order.id, false))}>Refuser (l’acheteur est remboursé)</button>
              </>
            )}
            {shipper && order.status === "ACCEPTED" && <button disabled={busy} className="btn-primary mt-4 w-full" onClick={() => run(() => ordersApi.transport(order.id))}>Prendre en charge la marchandise</button>}
            {shipper && order.status === "IN_TRANSIT" && <button disabled={busy} className="btn-primary mt-4 w-full" onClick={() => run(() => ordersApi.delivered(order.id))}>Déclarer la livraison</button>}
            {order.status === "DISPUTED" && <p className="muted mt-3">Les fonds sont bloqués jusqu’à la décision de l’administrateur.</p>}

            {isBuyer && order.status === "VALIDATED" && (
              reviewed ? <div className="mt-4"><Notice tone="success">Merci pour votre avis !</Notice></div> : (
                <div className="mt-4 space-y-3">
                  <h2 className="font-bold">Notez votre expérience</h2>
                  <div className="flex gap-1" role="radiogroup" aria-label="Note">{[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} sur 5`} onClick={() => setRating(n)}><Star size={26} className={n <= rating ? "fill-agri-amber text-agri-amber" : "text-agri-line"} /></button>)}</div>
                  <textarea className="field" rows={2} placeholder="Un commentaire (facultatif)" value={comment} onChange={(e) => setComment(e.target.value)} />
                  <button disabled={busy} className="btn-primary w-full" onClick={sendReview}>Envoyer mon avis</button>
                </div>
              )
            )}

            {actionError && <div className="mt-4"><ErrorBox message={actionError} /></div>}
            {order.status !== "CANCELLED" && order.status !== "CREATED" && <button className="btn-secondary mt-4 w-full" onClick={contact}>Contacter les participants</button>}
          </section>

          <aside className="card p-5">
            <h2 className="font-bold">{order.status === "VALIDATED" ? "Fonds libérés" : order.status === "CANCELLED" ? "Fonds" : "Fonds sécurisés"}</h2>
            <p className="mt-2 text-2xl font-extrabold">{money(order.total)}</p>
            <p className="muted mt-1">{order.status === "VALIDATED" ? "Versés aux bénéficiaires." : order.status === "CANCELLED" ? "Remboursés si déjà payés." : "Conservés sur AgriLink."}</p>
            <div className="mt-4 border-t border-agri-line pt-4 text-sm">
              <p>{money(farmerPart)} · {order.farmer.full_name}{isBuyer || isFarmer || isCarrier ? ` · ${order.farmer.phone ?? ""}` : ""}</p>
              {order.carrier && <p className="mt-2">{money(order.transport_total)} · {order.carrier.full_name}{order.carrier.phone ? ` · ${order.carrier.phone}` : ""}</p>}
              <p className="mt-2 text-xs text-agri-muted">Commission plateforme : {money(order.commission)} (à la charge du vendeur)</p>
              {order.delivery_address && <p className="mt-3 text-xs text-agri-muted">Livraison : {order.delivery_city} · {order.delivery_address}</p>}
              <p className="mt-3 text-xs text-agri-muted">Paiement simulé</p>
            </div>
          </aside>
        </div>
      </main>
    </Shell>
  );
}
