import type { ElementType, ReactNode } from "react";
import { AlertCircle, Loader2, SearchX } from "lucide-react";
import { ProductArt, VehicleArt } from "./illustrations";

export function Metric({ label, value, sub, icon: Icon }: { label: string; value: string; sub: string; icon: ElementType }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between"><span className="text-xs text-agri-muted">{label}</span><Icon size={18} className="text-agri-green" /></div>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
      <p className="mt-1 text-xs text-agri-muted">{sub}</p>
    </div>
  );
}

export function Loading({ label = "Chargement…" }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-sm text-agri-muted" role="status"><Loader2 className="animate-spin" size={18} />{label}</div>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex items-start gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <div className="flex-1">{message}{onRetry && <button onClick={onRetry} className="ml-3 font-semibold underline">Réessayer</button>}</div>
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card p-10 text-center">
      <SearchX className="mx-auto text-agri-muted" />
      <p className="mt-3 font-semibold">{title}</p>
      {hint && <p className="muted mt-1">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" }) {
  const cls = tone === "success" ? "bg-agri-light text-agri-green" : "bg-amber-50 text-amber-900";
  return <div className={`rounded-xl p-3 text-sm ${cls}`} role="status">{children}</div>;
}

/** Photo d'un produit : photo téléversée, sinon photo de démonstration, sinon illustration vectorielle. */
export function ProductImage({ src, name, className = "h-full w-full object-cover", art = "h-24 w-auto" }: { src: string | null; name: string; className?: string; art?: string }) {
  if (src) return <img src={src} alt={name} loading="lazy" className={className} />;
  return <div className="grid h-full w-full place-items-center bg-agri-light"><ProductArt name={name} className={art} /></div>;
}

export function VehicleImage({ src, type, label, className = "h-full w-full object-cover" }: { src: string | null; type: string; label: string; className?: string }) {
  if (src) return <img src={src} alt={label} loading="lazy" className={className} />;
  return <div className="grid h-full w-full place-items-center bg-agri-light"><VehicleArt type={type} className="h-20 w-auto" /></div>;
}
