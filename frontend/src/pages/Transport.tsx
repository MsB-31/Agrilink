import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageIntro, Shell } from "../components/Layout";
import { Empty, ErrorBox, Loading, Notice, VehicleImage } from "../components/Ui";
import { useAsync, useDebounced } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { catalogApi } from "../services/endpoints";
import { VEHICLE_LABEL, money, vehicleImage } from "../services/format";
import type { Vehicle, VehicleType } from "../types";

export default function Transport() {
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const [type, setType] = useState("");
  const [zone, setZone] = useState("");
  const debouncedZone = useDebounced(zone);
  const { data, error, loading, reload } = useAsync(() => catalogApi.vehicles({ type, zone: debouncedZone, page_size: 24 }), [type, debouncedZone]);

  const choose = (v: Vehicle) => {
    cart.setDelivery({ vehicleId: v.id, vehicleLabel: `${v.type_label} · ${v.carrier.full_name}`, vehiclePrice: Number(v.base_price) });
    navigate(cart.items.length ? "/commande" : "/catalogue");
  };

  return (
    <Shell>
      <main className="container-page py-10">
        <PageIntro eyebrow="Transport local" title="Le bon véhicule pour votre récolte." description="Comparez les capacités et les trajets. Échangez avec le transporteur une fois la commande passée." />
        <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="t">Type de véhicule</label>
            <select id="t" className="field" value={type} onChange={(e) => setType(e.target.value)}><option value="">Tous</option>{(Object.keys(VEHICLE_LABEL) as VehicleType[]).map((k) => <option key={k} value={k}>{VEHICLE_LABEL[k]}</option>)}</select></div>
          <div><label className="label" htmlFor="z">Zone ou trajet</label><input id="z" className="field" placeholder="Ouest, Douala…" value={zone} onChange={(e) => setZone(e.target.value)} /></div>
        </div>
        {user?.role === "BUYER" && cart.delivery.vehicleId && <div className="mb-4"><Notice tone="success">Transporteur choisi : {cart.delivery.vehicleLabel}. <Link to="/commande" className="font-semibold underline">Continuer ma commande</Link></Notice></div>}
        {loading && !data && <Loading />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.results.length === 0 && <Empty title="Aucun véhicule trouvé" hint="Essayez une autre zone ou un autre type de véhicule." />}
        {data && (
          <div className="grid gap-4 md:grid-cols-3">
            {data.results.map((v) => (
              <div className="card p-5" key={v.id}>
                <div className="h-28 overflow-hidden rounded-xl bg-agri-light"><VehicleImage src={vehicleImage(v)} type={v.type} label={v.type_label} /></div>
                <h2 className="mt-4 font-bold">{v.type_label} · {v.capacity_kg.toLocaleString("fr-FR")} kg</h2>
                <p className="mt-1 text-sm text-agri-muted">{v.zone}</p>
                <p className="mt-1 text-xs text-agri-muted">{v.carrier.full_name}{v.carrier.rating ? ` · ★ ${v.carrier.rating}` : ""}</p>
                <p className="mt-4 text-xl font-extrabold text-agri-green">Dès {money(v.base_price)}</p>
                {user?.role === "BUYER" && <button onClick={() => choose(v)} className="btn-primary mt-4 w-full">Choisir ce transporteur</button>}
                {!user && <Link to="/connexion" className="btn-secondary mt-4 w-full">Se connecter pour choisir</Link>}
              </div>
            ))}
          </div>
        )}
      </main>
    </Shell>
  );
}
