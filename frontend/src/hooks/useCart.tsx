import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { CartItem } from "../types";

/** Panier d'un acheteur : produits d'un seul agriculteur, transport facultatif, informations de livraison. */
export interface Delivery { recipient: string; phone: string; city: string; district: string; address: string; vehicleId: number | null; vehicleLabel: string; vehiclePrice: number }

const EMPTY_DELIVERY: Delivery = { recipient: "", phone: "", city: "", district: "", address: "", vehicleId: null, vehicleLabel: "", vehiclePrice: 0 };
const KEY = "agrilink.cart";

interface CartState {
  items: CartItem[];
  delivery: Delivery;
  pendingOrderId: number | null; // commande créée mais pas encore payée (paiement refusé, par exemple)
  add: (item: CartItem) => "ok" | "other_farmer";
  replaceWith: (item: CartItem) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  setDelivery: (patch: Partial<Delivery>) => void;
  setPendingOrder: (id: number | null) => void;
  clear: () => void;
  productsTotal: number;
  total: number;
}

const CartContext = createContext<CartState | null>(null);

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as { items: CartItem[]; delivery: Delivery; pendingOrderId: number | null } | null; }
  catch { return null; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const saved = load();
  const [items, setItems] = useState<CartItem[]>(saved?.items ?? []);
  const [delivery, setDeliveryState] = useState<Delivery>(saved?.delivery ?? EMPTY_DELIVERY);
  const [pendingOrderId, setPendingOrder] = useState<number | null>(saved?.pendingOrderId ?? null);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ items, delivery, pendingOrderId })); }, [items, delivery, pendingOrderId]);

  const add = useCallback((item: CartItem): "ok" | "other_farmer" => {
    let result: "ok" | "other_farmer" = "ok";
    setItems((cur) => {
      if (cur.length && cur[0].farmerId !== item.farmerId) { result = "other_farmer"; return cur; }
      const existing = cur.find((i) => i.productId === item.productId);
      if (existing) return cur.map((i) => (i.productId === item.productId ? { ...i, quantity: Math.min(item.stock, i.quantity + item.quantity) } : i));
      return [...cur, item];
    });
    return result;
  }, []);

  const value = useMemo<CartState>(() => {
    const productsTotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    return {
      items, delivery, pendingOrderId, productsTotal, total: productsTotal + delivery.vehiclePrice,
      add,
      replaceWith: (item) => { setItems([item]); setPendingOrder(null); },
      setQuantity: (id, q) => setItems((cur) => cur.map((i) => (i.productId === id ? { ...i, quantity: Math.max(i.minQuantity, Math.min(i.stock, q)) } : i))),
      remove: (id) => setItems((cur) => cur.filter((i) => i.productId !== id)),
      setDelivery: (patch) => setDeliveryState((d) => ({ ...d, ...patch })),
      setPendingOrder,
      clear: () => { setItems([]); setDeliveryState(EMPTY_DELIVERY); setPendingOrder(null); },
    };
  }, [items, delivery, pendingOrderId, add]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>.");
  return ctx;
}
