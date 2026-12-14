import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CircleHelp, UserRound } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { Notice } from "../components/Ui";
import { useAuth } from "../hooks/useAuth";
import { authApi } from "../services/endpoints";
import { ROLE_LABEL } from "../services/format";

export function Account() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setError(null); setSaved(false);
    try { setUser(await authApi.updateMe(f)); setSaved(true); } catch (err) { setError((err as Error).message); }
  };

  return (
    <Shell>
      <main className="container-page py-10">
        <PageIntro title="Mon compte" description="Gérez vos informations." />
        <div className="card max-w-xl p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-agri-light"><UserRound className="text-agri-green" /></div>
            <div><p className="font-bold">{user.full_name}</p><p className="text-xs text-agri-muted">{ROLE_LABEL[user.role]} · {user.email}{user.is_verified ? " · Compte vérifié" : ""}</p></div>
          </div>
          <form onSubmit={submit} className="mt-5 space-y-3 border-t border-agri-line pt-4">
            <div><label className="label" htmlFor="full_name">Nom complet</label><input id="full_name" name="full_name" className="field" defaultValue={user.full_name} required /></div>
            <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" className="field" defaultValue={user.phone ?? ""} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="region">Région</label><input id="region" name="region" className="field" defaultValue={user.region} /></div>
              <div><label className="label" htmlFor="city">Ville</label><input id="city" name="city" className="field" defaultValue={user.city} /></div>
            </div>
            {user.role === "FARMER" && <div><label className="label" htmlFor="main_crop">Culture principale</label><input id="main_crop" name="main_crop" className="field" defaultValue={user.main_crop} /></div>}
            {user.role === "CARRIER" && <div><label className="label" htmlFor="coverage_zone">Zone de couverture</label><input id="coverage_zone" name="coverage_zone" className="field" defaultValue={user.coverage_zone} /></div>}
            {saved && <Notice tone="success">Modifications enregistrées.</Notice>}
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <div className="flex gap-3"><button className="btn-primary">Enregistrer</button><button type="button" className="btn-secondary" onClick={() => { logout(); navigate("/"); }}>Se déconnecter</button></div>
          </form>
        </div>
      </main>
    </Shell>
  );
}

export function NotFound() {
  return (
    <Shell>
      <main className="container-page py-12">
        <PageIntro title="Page introuvable" description="La page demandée n’existe pas ou a été déplacée." />
        <div className="card flex max-w-2xl items-start gap-3 p-6"><CircleHelp className="mt-1 text-agri-green" /><div><p className="muted">Retournez à l’accueil pour continuer.</p><Link to="/" className="btn-primary mt-4">Accueil</Link></div></div>
      </main>
    </Shell>
  );
}
