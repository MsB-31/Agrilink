import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Product } from "../types";
import { money, productImage } from "../services/format";
import { ProductImage } from "./Ui";

export function ProductCard({ p }: { p: Product }) {
  return (
    <article className="card overflow-hidden">
      <Link to={`/produit/${p.id}`} className="block">
        <div className="h-36 bg-agri-light"><ProductImage src={productImage(p)} name={p.name} /></div>
        <div className="p-4">
          <p className="font-bold text-agri-ink">{p.name}</p>
          <p className="mt-1 text-xs text-agri-muted">{p.city} · {p.region}</p>
          <p className="mt-3 font-bold text-agri-green">{money(p.price)} <span className="text-xs font-normal text-agri-muted">/ {p.unit}</span></p>
          <p className="mt-1 text-xs text-agri-muted">Disponible · {p.stock} {p.unit}</p>
        </div>
      </Link>
      <div className="px-4 pb-4"><Link to={`/produit/${p.id}`} className="btn-secondary w-full">Voir le produit <ArrowRight size={15} /></Link></div>
    </article>
  );
}
