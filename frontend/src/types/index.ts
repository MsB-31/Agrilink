/** Types partagés : ils reflètent les réponses de l'API Django (voir docs/api/ENDPOINTS.md). */

export type ApiRole = "FARMER" | "BUYER" | "CARRIER" | "ADMIN";

export interface PublicUser {
  id: number;
  full_name: string;
  role: ApiRole;
  region: string;
  city: string;
  is_verified: boolean;
  rating: number | null;
  phone?: string; // visible uniquement pour les participants d'une commande
}

export interface Me {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role: ApiRole;
  region: string;
  city: string;
  main_crop: string;
  coverage_zone: string;
  is_verified: boolean;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ListingImage { id: number; image: string }

export interface Category { id: number; name: string }

export interface Product {
  id: number;
  farmer: PublicUser;
  category: number;
  category_name: string;
  name: string;
  description: string;
  price: string;
  unit: string;
  stock: number;
  min_quantity: number;
  region: string;
  city: string;
  status: "ACTIVE" | "PAUSED" | "SOLD_OUT";
  images: ListingImage[];
  created_at: string;
}

export type VehicleType = "PICKUP" | "VAN" | "TRICYCLE" | "TRUCK";

export interface Vehicle {
  id: number;
  carrier: PublicUser;
  type: VehicleType;
  type_label: string;
  description: string;
  capacity_kg: number;
  zone: string;
  base_price: string;
  is_available: boolean;
  images: ListingImage[];
  created_at: string;
}

export type OrderStatus =
  | "CREATED" | "PAID_ESCROW" | "ACCEPTED" | "IN_TRANSIT" | "DELIVERED" | "VALIDATED" | "DISPUTED" | "CANCELLED";

export interface OrderItem {
  id: number;
  product: number;
  product_name: string;
  unit: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}

export interface Order {
  id: number;
  reference: string;
  status: OrderStatus;
  status_label: string;
  buyer: PublicUser;
  farmer: PublicUser;
  carrier: PublicUser | null;
  vehicle: number | null;
  vehicle_label: string | null;
  items: OrderItem[];
  products_total: string;
  transport_total: string;
  commission: string;
  total: string;
  delivery_city: string;
  delivery_address: string;
  dispute_status: string | null;
  created_at: string;
  paid_at: string | null;
  delivered_at: string | null;
  validated_at: string | null;
}

export interface Wallet {
  role: ApiRole;
  pending: number;
  released: number;
  transactions: { id: number; order__reference: string; type: string; amount: number; provider: string; created_at: string }[];
}

export interface Message {
  id: number;
  sender: PublicUser;
  content: string;
  is_read: boolean;
  sent_at: string;
}

export interface Conversation {
  id: number;
  order: number | null;
  order_reference: string | null;
  product: number | null;
  product_name: string | null;
  participants: PublicUser[];
  last_message: Message | null;
  unread_count: number;
  created_at: string;
}

export interface Dispute {
  id: number;
  order: number;
  order_reference: string;
  order_status: string;
  order_total: string;
  opened_by_name: string;
  reason: string;
  status: "OPEN" | "RESOLVED";
  decision: string;
  opened_at: string;
}

export interface AdminStats {
  users: Record<string, number>;
  pending_verification: number;
  orders: Record<string, number>;
  open_disputes: number;
  volume_in_escrow: number;
  volume_released: number;
  commissions: number;
  active_products: number;
  available_vehicles: number;
}

export interface CartItem {
  productId: number;
  name: string;
  unit: string;
  price: number;
  quantity: number;
  minQuantity: number;
  stock: number;
  farmerId: number;
  farmerName: string;
  city: string;
  image: string | null;
}
