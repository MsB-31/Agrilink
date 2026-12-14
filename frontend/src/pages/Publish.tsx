import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageIntro, Shell } from "../components/Layout";
import { ImageUploader } from "../components/ImageUploader";
import { ErrorBox } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { catalogApi } from "../services/endpoints";
import { VEHICLE_LABEL } from "../services/format";
import type { VehicleType } from "../types";

const REGIONS = ["Adamaoua", "Centre", "Est", "Extrême-Nord", "Littoral", "Nord", "Nord-Ouest", "Ouest", "Sud", "Sud-Ouest"];

/** Envoie les photos une par une ; retourne le nombre de photos refusées par le serveur. */
async function uploadAll(files: File[], send: (f: File) => Promise<unknown>) {
  let failed = 0;
  for (const f of files) { try { await send(f); } catch { failed += 1; } }
  return failed;
}

export function PublishProduct() {
  const navigate = useNavigate();
  const categories = useAsync(() => catalogApi.categories(), []);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setError(null); setBusy(true);
    try {
      const p = await catalogApi.createProduct({
        category: Number(f.category), name: f.name, description: f.description, price: Number(f.price), unit: f.unit,
        stock: Number(f.stock), min_quantity: Number(f.min_quantity || 1), region: f.region, city: f.city,
      });
      const failed = await uploadAll(files, (file) => catalogApi.addProductImage(p.id, file));
      if (failed) alert(`L'annonce est publiée, mais ${failed} photo(s) n'ont pas pu être envoyées. Vous pourrez réessayer plus tard.`);
      navigate("/agriculteur");
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <Shell>
      <main className="container-page max-w-3xl py-10">
        <PageIntro title="Publier un produit" description="Ajoutez une récolte au marché local." />
        <form onSubmit={submit} className="card space-y-4 p-5 sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Nom du produit</label><input id="name" name="name" required className="field" placeholder="Tomates fraîches" /></div>
            <div><label className="label" htmlFor="category">Catégorie</label>
              <select id="category" name="category" required className="field"><option value="">Choisir</option>{categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          </div>
          <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" rows={3} className="field" placeholder="Récolte de la semaine, calibre, conditionnement…" /></div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div><label className="label" htmlFor="price">Prix (FCFA)</label><input id="price" name="price" type="number" min="1" required className="field" /></div>
            <div><label className="label" htmlFor="unit">Unité</label><select id="unit" name="unit" className="field">{["kg", "pièce", "régime", "sac", "caisse"].map((u) => <option key={u}>{u}</option>)}</select></div>
            <div><label className="label" htmlFor="stock">Stock</label><input id="stock" name="stock" type="number" min="1" required className="field" /></div>
            <div><label className="label" htmlFor="min_quantity">Minimum</label><input id="min_quantity" name="min_quantity" type="number" min="1" defaultValue={1} className="field" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="region">Région</label><select id="region" name="region" className="field"><option value="">Choisir</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></div>
            <div><label className="label" htmlFor="city">Ville ou localité</label><input id="city" name="city" className="field" /></div>
          </div>
          <ImageUploader files={files} onChange={setFiles} />
          {error && <ErrorBox message={error} />}
          <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? "Publication…" : "Publier le produit"}</button><Link to="/agriculteur" className="btn-secondary">Annuler</Link></div>
        </form>
      </main>
    </Shell>
  );
}

export function PublishVehicle() {
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setError(null); setBusy(true);
    try {
      const v = await catalogApi.createVehicle({ type: f.type, description: f.description, capacity_kg: Number(f.capacity_kg), zone: f.zone, base_price: Number(f.base_price) });
      const failed = await uploadAll(files, (file) => catalogApi.addVehicleImage(v.id, file));
      if (failed) alert(`Le véhicule est publié, mais ${failed} photo(s) n'ont pas pu être envoyées. Vous pourrez réessayer plus tard.`);
      navigate("/transporteur");
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <Shell>
      <main className="container-page max-w-3xl py-10">
        <PageIntro title="Publier un véhicule" description="Présentez votre véhicule, sa capacité et ses trajets." />
        <form onSubmit={submit} className="card space-y-4 p-5 sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="type">Type de véhicule</label>
              <select id="type" name="type" required className="field">{(Object.keys(VEHICLE_LABEL) as VehicleType[]).map((k) => <option key={k} value={k}>{VEHICLE_LABEL[k]}</option>)}</select></div>
            <div><label className="label" htmlFor="capacity_kg">Capacité (kg)</label><input id="capacity_kg" name="capacity_kg" type="number" min="1" required className="field" /></div>
          </div>
          <div><label className="label" htmlFor="description">Description</label><input id="description" name="description" className="field" placeholder="Pick-up bâché, frigorifique…" maxLength={200} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="zone">Zone ou trajet</label><input id="zone" name="zone" required className="field" placeholder="Bafoussam → Douala" /></div>
            <div><label className="label" htmlFor="base_price">Tarif de base (FCFA)</label><input id="base_price" name="base_price" type="number" min="0" required className="field" /></div>
          </div>
          <ImageUploader files={files} onChange={setFiles} />
          {error && <ErrorBox message={error} />}
          <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? "Publication…" : "Publier le véhicule"}</button><Link to="/transporteur" className="btn-secondary">Annuler</Link></div>
        </form>
      </main>
    </Shell>
  );
}
