import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "../components/layout/Layout.jsx";
import { PageLoader } from "../components/common/States.jsx";
import { NotFound, Forbidden } from "../pages/ErrorPages.jsx";
import { useAuth } from "../context/AuthContext.jsx";

import Home from "../pages/Home.jsx";
import Products from "../pages/Products.jsx";
import ProductDetails from "../pages/ProductDetails.jsx";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import Cart from "../pages/Cart.jsx";
import Favorites from "../pages/Favorites.jsx";
import Checkout from "../pages/Checkout.jsx";
import Orders from "../pages/Orders.jsx";
import OrderDetails from "../pages/OrderDetails.jsx";
import Profile from "../pages/Profile.jsx";
import SellerDashboard from "../pages/SellerDashboard.jsx";
import AdminDashboard from "../pages/AdminDashboard.jsx";

/** Requires authentication; redirects to /login remembering the destination. */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return children;
}

/** Requires a specific role; shows a proper 403 otherwise. */
function RoleRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (user.role !== role) return <Forbidden />;
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Products />} />
        <Route path="products/:slug" element={<ProductDetails />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="cart" element={<Cart />} />

        <Route path="favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
        <Route path="checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

        <Route path="seller" element={<RoleRoute role="SELLER"><SellerDashboard /></RoleRoute>} />
        <Route path="admin" element={<RoleRoute role="ADMIN"><AdminDashboard /></RoleRoute>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
