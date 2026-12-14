import { Navigate, Route, Routes } from "react-router-dom";
import { RequireRole } from "./components/RequireRole";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";
import Catalog from "./pages/Catalog";
import { Cart, Delivery, Payment } from "./pages/Checkout";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import Messages from "./pages/Messages";
import { Account, NotFound } from "./pages/Misc";
import ProductDetail from "./pages/ProductDetail";
import { PublishProduct, PublishVehicle } from "./pages/Publish";
import Tracking from "./pages/Tracking";
import Transport from "./pages/Transport";

export default function App() {
  return (
    <Routes>
      {/* Pages publiques */}
      <Route path="/" element={<Home />} />
      <Route path="/catalogue" element={<Catalog />} />
      <Route path="/produit/:id" element={<ProductDetail />} />
      <Route path="/transport" element={<Transport />} />
      <Route path="/connexion" element={<Auth />} />
      <Route path="/inscription/:role" element={<Auth signup />} />

      {/* Tableaux de bord par rôle */}
      <Route path="/agriculteur" element={<RequireRole roles={["FARMER"]}><Dashboard /></RequireRole>} />
      <Route path="/acheteur" element={<RequireRole roles={["BUYER"]}><Dashboard /></RequireRole>} />
      <Route path="/transporteur" element={<RequireRole roles={["CARRIER"]}><Dashboard /></RequireRole>} />
      <Route path="/administration" element={<RequireRole roles={["ADMIN"]}><Admin /></RequireRole>} />

      {/* Publication */}
      <Route path="/publier-produit" element={<RequireRole roles={["FARMER"]}><PublishProduct /></RequireRole>} />
      <Route path="/publier-vehicule" element={<RequireRole roles={["CARRIER"]}><PublishVehicle /></RequireRole>} />

      {/* Parcours d'achat */}
      <Route path="/panier" element={<RequireRole roles={["BUYER"]}><Cart /></RequireRole>} />
      <Route path="/commande" element={<RequireRole roles={["BUYER"]}><Delivery /></RequireRole>} />
      <Route path="/paiement" element={<RequireRole roles={["BUYER"]}><Payment /></RequireRole>} />

      {/* Espace connecté */}
      <Route path="/suivi/:id" element={<RequireRole><Tracking /></RequireRole>} />
      <Route path="/messages" element={<RequireRole><Messages /></RequireRole>} />
      <Route path="/compte" element={<RequireRole><Account /></RequireRole>} />

      <Route path="/commandes" element={<Navigate to="/acheteur" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
