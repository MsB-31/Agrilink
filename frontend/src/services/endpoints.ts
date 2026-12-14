/** Fonctions typées d'accès à l'API, regroupées par domaine. */
import type {
  AdminStats, Category, Conversation, Dispute, Me, Message, Order, Paginated, Product, Vehicle, Wallet,
} from "../types";
import { api, tokens } from "./api";

export const authApi = {
  async login(email: string, password: string): Promise<Me> {
    const r = await api.post<{ access: string; refresh: string; user: Me }>("/auth/login", { email, password });
    tokens.set(r.access, r.refresh);
    return r.user;
  },
  register: (body: Record<string, string>) => api.post<Me>("/auth/register", body),
  me: () => api.get<Me>("/me"),
  updateMe: (body: Partial<Me>) => api.patch<Me>("/me", body),
  logout: () => tokens.clear(),
};

export const catalogApi = {
  categories: () => api.get<Category[]>("/categories"),
  products: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Product>>("/products", params),
  product: (id: number | string) => api.get<Product>(`/products/${id}`),
  createProduct: (body: Record<string, unknown>) => api.post<Product>("/products", body),
  updateProduct: (id: number, body: Record<string, unknown>) => api.patch<Product>(`/products/${id}`, body),
  deleteProduct: (id: number) => api.delete(`/products/${id}`),
  addProductImage: (id: number, file: File) => {
    const f = new FormData(); f.append("image", file);
    return api.upload(`/products/${id}/images`, f);
  },
  vehicles: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Vehicle>>("/vehicles", params),
  createVehicle: (body: Record<string, unknown>) => api.post<Vehicle>("/vehicles", body),
  updateVehicle: (id: number, body: Record<string, unknown>) => api.patch<Vehicle>(`/vehicles/${id}`, body),
  deleteVehicle: (id: number) => api.delete(`/vehicles/${id}`),
  addVehicleImage: (id: number, file: File) => {
    const f = new FormData(); f.append("image", file);
    return api.upload(`/vehicles/${id}/images`, f);
  },
};

export const ordersApi = {
  list: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Order>>("/orders", params),
  get: (id: number | string) => api.get<Order>(`/orders/${id}`),
  create: (body: { items: { product: number; quantity: number }[]; vehicle?: number | null; delivery_city: string; delivery_address?: string }) =>
    api.post<Order>("/orders", body),
  pay: (id: number, provider: "MTN_MOMO" | "ORANGE_MONEY", phone: string) => api.post<Order>(`/orders/${id}/pay`, { provider, phone }),
  cancel: (id: number) => api.post<Order>(`/orders/${id}/cancel`),
  accept: (id: number, accept: boolean) => api.post<Order>(`/orders/${id}/accept`, { accept }),
  transport: (id: number) => api.post<Order>(`/orders/${id}/transport`),
  delivered: (id: number) => api.post<Order>(`/orders/${id}/delivered`),
  confirm: (id: number) => api.post<Order>(`/orders/${id}/confirm`),
  dispute: (id: number, reason: string) => api.post<Order>(`/orders/${id}/dispute`, { reason }),
  review: (id: number, target: number, rating: number, comment: string) => api.post(`/orders/${id}/reviews`, { target, rating, comment }),
  wallet: () => api.get<Wallet>("/wallet"),
};

export const messagingApi = {
  conversations: () => api.get<Conversation[]>("/conversations"),
  open: (target: { order: number } | { product: number }) => api.post<Conversation>("/conversations", target),
  messages: (id: number) => api.get<Message[]>(`/conversations/${id}/messages`),
  send: (id: number, content: string) => api.post<Message>(`/conversations/${id}/messages`, { content }),
};

export const adminApi = {
  stats: () => api.get<AdminStats>("/admin/stats"),
  users: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Me & { is_active: boolean }>>("/admin/users", params),
  setUser: (id: number, body: { is_verified?: boolean; is_active?: boolean }) => api.patch(`/admin/users/${id}`, body),
  products: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Product>>("/admin/products", params),
  setProduct: (id: number, status: string) => api.patch(`/admin/products/${id}`, { status }),
  vehicles: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Vehicle>>("/admin/vehicles", params),
  setVehicle: (id: number, is_available: boolean) => api.patch(`/admin/vehicles/${id}`, { is_available }),
  disputes: (params?: Record<string, string | number | undefined>) => api.get<Paginated<Dispute>>("/admin/disputes", params),
  resolve: (id: number, decision: "RELEASE" | "REFUND") => api.post(`/admin/disputes/${id}/resolve`, { decision }),
};
