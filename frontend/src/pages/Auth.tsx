import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Check, ShieldCheck } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { useAuth } from "../hooks/useAuth";
import { authApi } from "../services/endpoints";
import { ROLE_HOME, ROLE_LABEL, SLUG_TO_ROLE } from "../services/format";
import type { ApiRole } from "../types";

const REGIONS = ["Adamaoua", "Centre", "Est", "Extrême-Nord", "Littoral", "Nord", "Nord-Ouest", "Ouest", "Sud", "Sud-Ouest"];
const CHOICES: ApiRole[] = ["FARMER", "BUYER", "CARRIER"];

export default function Auth({ signup = false }: { signup?: boolean }) {
  const { role: slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [role, setRole] = useState<ApiRole>(signup && slug && SLUG_TO_ROLE[slug] ? SLUG_TO_ROLE[slug] : "BUYER");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setError(null);
    setBusy(true);
    try {
      if (signup) {
        const body: Record<string, string> = { email: form.email, password: form.password, full_name: form.full_name, phone: form.phone, role, region: form.region ?? "", city: form.city ?? "" };
        if (role === "FARMER") body.main_crop = form.main_crop ?? "";
        if (role === "CARRIER") body.coverage_zone = form.coverage_zone ?? "";
        await authApi.register(body);
      }
      const user = await login(form.email, form.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? ROLE_HOME[user.role], { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <main className="container-page grid min-h-[70vh] items-start gap-8 py-10 md:grid-cols-[1fr_.8fr]">
        <div className="card p-5 sm:p-8">
          <PageIntro
            eyebrow={signup ? "Rejoindre la communauté" : "Heureux de vous revoir"}
            title={signup ? "Un compte, de nouveaux liens." : "Vos liens locaux, à portée de main."}
            description={signup ? "Choisissez votre espace et renseignez les informations essentielles." : "Retrouvez vos commandes, vos annonces et vos échanges au même endroit."}
          />
          {signup && (
            <>
              <span className="label">Votre espace</span>
              <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Type de compte">
                {CHOICES.map((r) => (
                  <button type="button" role="radio" aria-checked={role === r} key={r} onClick={() => setRole(r)}
                    className={`rounded-xl border p-3 text-xs font-semibold ${role === r ? "border-agri-green bg-agri-light text-agri-green" : "border-agri-line"}`}>{ROLE_LABEL[r]}</button>
                ))}
              </div>
            </>
          )}
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {signup && (
              <>
                <div><label className="label" htmlFor="full_name">Nom complet</label><input id="full_name" name="full_name" required className="field" placeholder="Ex. Marie Kamga" /></div>
                <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" required className="field" placeholder="237677000000" inputMode="tel" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label" htmlFor="region">Région</label><select id="region" name="region" className="field"><option value="">Choisir</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></div>
                  <div><label className="label" htmlFor="city">Ville ou localité</label><input id="city" name="city" className="field" placeholder="Bafoussam" /></div>
                </div>
                {role === "FARMER" && <div><label className="label" htmlFor="main_crop">Culture principale</label><input id="main_crop" name="main_crop" className="field" placeholder="Tomates, maïs…" /></div>}
                {role === "CARRIER" && <div><label className="label" htmlFor="coverage_zone">Zone de couverture</label><input id="coverage_zone" name="coverage_zone" className="field" placeholder="Ouest et Littoral" /></div>}
              </>
            )}
            <div><label className="label" htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="field" placeholder="vous@exemple.com" /></div>
            <div>
              <label className="label" htmlFor="password">Mot de passe</label>
              <div className="relative">
                <input id="password" name="password" required minLength={8} autoComplete={signup ? "new-password" : "current-password"} type={show ? "text" : "password"} className="field pr-24" placeholder="8 caractères minimum" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-xs font-semibold text-agri-green">{show ? "Masquer" : "Afficher"}</button>
              </div>
            </div>
            {signup && <label className="flex gap-2 text-xs text-agri-muted"><input required type="checkbox" /> J’accepte les conditions d’utilisation et la politique de confidentialité.</label>}
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? "Veuillez patienter…" : signup ? "Créer mon compte" : "Se connecter"}</button>
          </form>
          <p className="mt-5 text-center text-sm text-agri-muted">
            {signup ? "Déjà un compte ? " : "Pas encore de compte ? "}
            <Link className="font-semibold text-agri-green" to={signup ? "/connexion" : "/inscription/acheteur"}>{signup ? "Se connecter" : "Créer un compte"}</Link>
          </p>
        </div>
        <aside className="rounded-2xl bg-agri-light p-7">
          <ShieldCheck size={30} className="text-agri-green" />
          <h2 className="mt-4 text-2xl font-bold">{signup ? "Bienvenue sur AgriLink." : "Un espace pour chaque métier."}</h2>
          <p className="mt-2 text-sm leading-6 text-agri-muted">{signup ? "Vos coordonnées ne sont jamais affichées publiquement." : "Agriculteur, acheteur ou transporteur : chacun retrouve ses activités au même endroit."}</p>
          <ul className="mt-6 space-y-3 text-sm">
            {["Des échanges centralisés", "Des commandes suivies simplement", "Un paiement protégé jusqu’à réception"].map((x) => <li className="flex gap-2" key={x}><Check size={17} className="text-agri-green" />{x}</li>)}
          </ul>
        </aside>
      </main>
    </Shell>
  );
}
