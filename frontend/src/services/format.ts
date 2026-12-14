import type { ApiRole, CartItem, OrderStatus, Product, VehicleType } from "../types";

export const money = (n: number | string) => `${Number(n).toLocaleString("fr-FR")} FCFA`;

export const ROLE_LABEL: Record<ApiRole, string> = {
  FARMER: "Agriculteur", BUYER: "Acheteur", CARRIER: "Transporteur", ADMIN: "Administrateur",
};

/** Segment d'URL d'inscription ↔ rôle API. */
export const SLUG_TO_ROLE: Record<string, ApiRole> = { agriculteur: "FARMER", acheteur: "BUYER", transporteur: "CARRIER" };

export const ROLE_HOME: Record<ApiRole, string> = {
  FARMER: "/agriculteur", BUYER: "/acheteur", CARRIER: "/transporteur", ADMIN: "/administration",
};

export const VEHICLE_LABEL: Record<VehicleType, string> = {
  PICKUP: "Pick-up", VAN: "Camionnette", TRICYCLE: "Tricycle", TRUCK: "Camion",
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  CREATED: "Créée", PAID_ESCROW: "Payée, en séquestre", ACCEPTED: "Acceptée", IN_TRANSIT: "En transport",
  DELIVERED: "Livrée", VALIDATED: "Validée", DISPUTED: "Litige en cours", CANCELLED: "Annulée",
};

/** Étapes affichées dans la frise de suivi. */
export const TIMELINE: { key: OrderStatus; label: string }[] = [
  { key: "PAID_ESCROW", label: "Payée" }, { key: "ACCEPTED", label: "Acceptée" },
  { key: "IN_TRANSIT", label: "En transport" }, { key: "DELIVERED", label: "Livrée" }, { key: "VALIDATED", label: "Validée" },
];

export const dateFr = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

/** Photos de démonstration locales (WebP légers), utilisées lorsqu'une annonce n'a pas encore de photo. */
const STATIC_PRODUCT_IMAGES: [string, string][] = [
  ["tomate", "tomates"], ["carotte", "carottes"], ["plantain", "plantains-murs"],
  ["chou", "choux-verts"], ["avocat", "avocats"], ["ananas", "ananas"],
];
const STATIC_VEHICLE_IMAGES: Record<VehicleType, string> = {
  PICKUP: "pickup", VAN: "camion", TRUCK: "camion", TRICYCLE: "tricycle",
};

export function productImage(p: Pick<Product, "name" | "images">): string | null {
  if (p.images?.length) return p.images[0].image;
  const n = p.name.toLowerCase();
  const hit = STATIC_PRODUCT_IMAGES.find(([k]) => n.includes(k));
  return hit ? `/images/produits/${hit[1]}.webp` : null;
}

export function vehicleImage(v: { type: VehicleType; images: { image: string }[] }): string {
  return v.images?.length ? v.images[0].image : `/images/produits/${STATIC_VEHICLE_IMAGES[v.type]}.webp`;
}

export function toCartItem(p: Product, quantity: number): CartItem {
  return {
    productId: p.id, name: p.name, unit: p.unit, price: Number(p.price), quantity, minQuantity: p.min_quantity,
    stock: p.stock, farmerId: p.farmer.id, farmerName: p.farmer.full_name, city: p.city, image: productImage(p),
  };
}
