import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import type { ApiRole } from "../types";
import { useAuth } from "../hooks/useAuth";
import { ROLE_HOME } from "../services/format";
import { PageIntro, Shell } from "./Layout";
import { Loading } from "./Ui";

/** Protège une page : connexion obligatoire et, éventuellement, rôles autorisés (le serveur revalide toujours). */
export function RequireRole({ roles, children }: { roles?: ApiRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Shell><Loading /></Shell>;
  if (!user) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <Shell>
        <main className="container-page py-12">
          <PageIntro title="Accès réservé" description="Cette page n'est pas disponible pour votre type de compte." />
          <div className="card flex max-w-xl items-start gap-3 p-5">
            <ShieldAlert className="mt-1 text-agri-green" />
            <div><p className="muted">Retournez à votre espace pour continuer.</p><Link to={ROLE_HOME[user.role]} className="btn-primary mt-4">Mon espace</Link></div>
          </div>
        </main>
      </Shell>
    );
  }
  return <>{children}</>;
}
