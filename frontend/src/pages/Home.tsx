import { Link } from "react-router-dom";
import { Leaf, ShieldCheck, ShoppingBasket, Truck } from "lucide-react";
import { PageIntro, Shell } from "../components/Layout";
import { ProductCard } from "../components/ProductCard";
import { ErrorBox, Loading } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { catalogApi } from "../services/endpoints";

const STEPS = [
  { n: "01", t: "Créez votre compte", d: "Choisissez votre rôle et renseignez l’essentiel." },
  { n: "02", t: "Trouvez votre partenaire", d: "Découvrez des produits, échangez et organisez le transport." },
  { n: "03", t: "Confirmez la livraison", d: "Vérifiez votre commande avant la libération du paiement." },
];
const ROLES = [
  { icon: Leaf, t: "Agriculteur", d: "Publiez vos produits, recevez et gérez vos commandes.", to: "/inscription/agriculteur" },
  { icon: ShoppingBasket, t: "Acheteur", d: "Achetez des produits locaux et suivez vos commandes.", to: "/inscription/acheteur" },
  { icon: Truck, t: "Transporteur", d: "Publiez vos véhicules et proposez vos services.", to: "/inscription/transporteur" },
];

export default function Home() {
  const { data, error, loading, reload } = useAsync(async () => {
    const [featured, vehicles] = await Promise.all([catalogApi.products({ page_size: 4 }), catalogApi.vehicles({ page_size: 1 })]);
    return { featured, vehicleCount: vehicles.count };
  }, []);

  return (
    <Shell>
      <main>
        <section className="bg-agri-paper">
          <div className="container-page grid items-center gap-10 py-14 md:grid-cols-[1.05fr_.95fr] md:py-20">
            <div>
              <p className="text-xs font-bold tracking-[.18em] text-agri-green">DU CHAMP AU MARCHÉ · CAMEROUN</p>
              <h1 className="mt-4 text-5xl font-extrabold leading-[1.08] tracking-tight text-agri-ink sm:text-6xl">De nos terres,<br /><span className="text-agri-green">à votre table.</span></h1>
              <p className="mt-5 max-w-lg text-lg leading-8 text-agri-muted">Achetez local, vendez simplement. AgriLink réunit agriculteurs, acheteurs et transporteurs, en toute confiance.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/inscription/acheteur" className="btn-primary">Créer un compte</Link>
                <Link to="/catalogue" className="btn-secondary">Explorer le marché</Link>
              </div>
              <p className="mt-5 flex items-center gap-2 text-xs text-agri-muted"><ShieldCheck size={16} /> Pensé pour vous, même avec une connexion lente.</p>
            </div>
            <div className="card relative overflow-hidden bg-white p-5 sm:p-7">
              <div className="rounded-2xl bg-agri-light p-6">
                <div className="flex items-center justify-between"><span className="pill">Marché local</span><span className="text-xs text-agri-muted">Cameroun</span></div>
                <div className="mt-8 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white p-4"><Leaf className="text-agri-green" /><p className="mt-3 text-2xl font-bold">{data ? data.featured.count : "–"}</p><p className="text-xs text-agri-muted">Produits locaux</p></div>
                  <div className="rounded-xl bg-white p-4"><Truck className="text-agri-green" /><p className="mt-3 text-2xl font-bold">{data ? data.vehicleCount : "–"}</p><p className="text-xs text-agri-muted">Offres transport</p></div>
                </div>
                <div className="mt-3 rounded-xl bg-white p-4">
                  <p className="text-xs text-agri-muted">Votre marché, simplement</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-agri-light"><div className="h-full w-3/4 rounded-full bg-agri-green" /></div>
                  <p className="mt-2 text-xs font-semibold">Local · Direct · Ensemble</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page py-14">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-widest text-agri-green">Fraîchement sur le marché</p><h2 className="section-title mt-2">Les produits du moment</h2></div>
            <Link to="/catalogue" className="hidden text-sm font-semibold text-agri-green sm:block">Voir le catalogue →</Link>
          </div>
          {loading && <Loading />}
          {error && <ErrorBox message={error} onRetry={reload} />}
          {data && <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{data.featured.results.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
          <Link to="/catalogue" className="btn-secondary mt-5 w-full sm:hidden">Voir tout le catalogue</Link>
        </section>

        <section className="bg-white py-14">
          <div className="container-page">
            <PageIntro eyebrow="Simple, du premier contact à la livraison" title="Un seul lien, trois étapes." />
            <div className="grid gap-4 md:grid-cols-3">
              {STEPS.map((x) => (
                <div className="rounded-2xl bg-agri-paper p-6" key={x.n}>
                  <span className="text-3xl font-extrabold text-agri-green">{x.n}</span>
                  <h3 className="mt-4 font-bold">{x.t}</h3><p className="mt-2 text-sm text-agri-muted">{x.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page py-14">
          <PageIntro eyebrow="À chacun sa place" title="Trois métiers, une même communauté." />
          <div className="grid gap-4 md:grid-cols-3">
            {ROLES.map((x) => (
              <Link key={x.t} to={x.to} className="card p-6 transition hover:-translate-y-1">
                <x.icon className="text-agri-green" size={26} /><h3 className="mt-4 text-lg font-bold">{x.t}</h3>
                <p className="mt-2 text-sm text-agri-muted">{x.d}</p><span className="mt-5 inline-block text-sm font-semibold text-agri-green">Rejoindre →</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="bg-agri-light py-10">
          <div className="container-page flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold">Votre argent est protégé.</h2>
              <p className="mt-2 max-w-xl text-sm text-agri-muted">Le paiement est conservé sur AgriLink jusqu’à ce que l’acheteur confirme la livraison.</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold"><ShieldCheck className="text-agri-green" /> Paiement simulé · Aucun débit réel</div>
          </div>
        </section>
      </main>
    </Shell>
  );
}
