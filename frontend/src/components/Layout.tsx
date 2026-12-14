import { useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ClipboardList, Leaf, Menu, MessageCircle, ShoppingBasket, UserRound, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { ROLE_HOME } from "../services/format";

function Header() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const home = user ? ROLE_HOME[user.role] : "/connexion";
  const close = () => setOpen(false);
  const signOut = () => { logout(); close(); navigate("/"); };

  return (
    <header className="sticky top-0 z-30 border-b border-agri-line bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-agri-green">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-agri-light"><Leaf size={21} /></span>AgriLink
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink className="navlink" to="/catalogue">{user ? "Marché" : "Produits"}</NavLink>
          <NavLink className="navlink" to="/transport">{user ? "Transport" : "Transporteurs"}</NavLink>
          {user && <NavLink className="navlink" to={home}>{user.role === "ADMIN" ? "Administration" : "Mon espace"}</NavLink>}
          {user && <NavLink className="navlink" to="/messages">Messages</NavLink>}
          {user?.role === "BUYER" && <NavLink className="navlink" to="/panier">Panier{items.length ? ` (${items.length})` : ""}</NavLink>}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link to="/compte" className="text-sm font-semibold text-agri-ink">{user.full_name}</Link>
              <button onClick={signOut} className="btn-secondary">Se déconnecter</button>
            </>
          ) : (
            <>
              <Link to="/connexion" className="text-sm font-semibold text-agri-ink">Se connecter</Link>
              <Link to="/inscription/acheteur" className="btn-primary">Créer un compte</Link>
            </>
          )}
        </div>
        <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Ouvrir le menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="border-t border-agri-line bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            <Link to="/catalogue" onClick={close}>Produits / Marché</Link>
            <Link to="/transport" onClick={close}>Transporteurs</Link>
            {user ? (
              <>
                <Link to={home} onClick={close}>Mon espace</Link>
                <button className="text-left" onClick={signOut}>Se déconnecter</button>
              </>
            ) : (
              <>
                <Link to="/connexion" onClick={close}>Se connecter</Link>
                <Link to="/inscription/acheteur" onClick={close} className="btn-primary">Créer un compte</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-agri-ink py-9 text-white">
      <div className="container-page flex flex-col justify-between gap-5 sm:flex-row">
        <div>
          <div className="text-xl font-bold">AgriLink</div>
          <p className="mt-1 text-sm text-white/70">Le lien direct entre nos terres et nos marchés.</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-white/75">
          <a href="#aide">Aide et contact</a><a href="#conditions">Conditions</a><a href="#confidentialite">Confidentialité</a>
        </div>
      </div>
      <div className="container-page mt-7 border-t border-white/15 pt-5 text-xs text-white/55">© 2026 AgriLink · Cultivons les liens, au Cameroun.</div>
    </footer>
  );
}

function MobileNav() {
  const { user } = useAuth();
  if (!user) return null;
  const items = [
    { to: "/catalogue", label: "Marché", icon: ShoppingBasket },
    { to: ROLE_HOME[user.role], label: "Mon espace", icon: ClipboardList },
    { to: "/messages", label: "Messages", icon: MessageCircle },
    { to: "/compte", label: "Compte", icon: UserRound },
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-agri-line bg-white px-2 py-2 md:hidden">
      {items.map((x) => (
        <Link key={x.to} to={x.to} className="flex flex-col items-center gap-1 py-1 text-[11px] text-agri-muted"><x.icon size={19} />{x.label}</Link>
      ))}
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return <><Header />{children}<Footer /><MobileNav /></>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="mb-7">
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-agri-green">{eyebrow}</p>}
      <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-agri-ink sm:text-4xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-agri-muted">{description}</p>}
    </div>
  );
}
