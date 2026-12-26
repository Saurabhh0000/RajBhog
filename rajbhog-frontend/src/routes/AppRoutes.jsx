import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import Login from "../pages/Login";
import Home from "../pages/Home";
import BhogMitraWidget from "../components/BhogMitraWidget";
import { ADMIN_BASE } from "./adminPath";

/* ADMIN (lazy-loaded so public bundle does not expose admin chunks) */
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const AdminCategories = lazy(() => import("../pages/AdminCategories"));
const AdminProducts = lazy(() => import("../pages/AdminProducts"));
const AdminOrders = lazy(() => import("../pages/AdminOrders"));
const AdminPayments = lazy(() => import("../pages/AdminPayments"));
const AdminCoupons = lazy(() => import("../pages/AdminCoupons"));
const AdminCampaigns = lazy(() => import("../pages/AdminCampaigns"));
const AdminVisitorLeads = lazy(() => import("../pages/AdminVisitorLeads"));
const AdminReviews = lazy(() => import("../pages/AdminReviews"));
const AdminContacts = lazy(() => import("../pages/AdminContacts"));
const AdminSettings = lazy(() => import("../pages/AdminSettings"));
const AdminDeliveryBoys = lazy(() => import("../pages/AdminDeliveryBoys"));
const AdminRiderAttendance = lazy(() => import("../pages/AdminRiderAttendance"));
const AdminRiderPayouts = lazy(() => import("../pages/AdminRiderPayouts"));
const AdminLayout = lazy(() => import("../layouts/AdminLayout"));

/* DELIVERY BOY */
import DeliveryLayout from "../layouts/DeliveryLayout";
import DeliveryDashboard from "../pages/DeliveryDashboard";
import DeliveryEarnings from "../pages/DeliveryEarnings";
import DeliverySettings from "../pages/DeliverySettings";
import DeliveryAttendance from "../pages/DeliveryAttendance";

/* USER */
import UserDashboard from "../pages/UserDashboard";
import UserLayout from "../layouts/UserLayout";
import ProfileSetupDialog from "../pages/ProfileSetupDialog";
import UserSettings from "../pages/UserSettings";
import CategoryProducts from "../pages/CategoryProducts";
import UserCheckout from "../pages/UserCheckout";
import ProtectedRoute from "./ProtectedRoute";
import ProductDetail from "../pages/ProductDetail";
import UserCart from "../pages/UserCart";
import OrderDetail from "../pages/OrderDetail";
import UserOrders from "../pages/UserOrders";
import MyContacts from "../pages/MyContacts";
import UserCategories from "../pages/UserCategories";
import UserContactUs from "../pages/UserContactUs";
import UserWallet from "../pages/UserWallet";

/* PUBLIC */
import ProductList from "../pages/ProductList";
import PublicProductDetail from "../pages/PublicProductDetail";
import ContactUs from "../pages/ContactUs";

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* PUBLIC */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/products/:slug" element={<ProductList />} />
        <Route path="/product/:slug" element={<PublicProductDetail />} />
        <Route path="/contact" element={<ContactUs />} />

        {/* HIDDEN ADMIN PORTAL */}
        <Route
          path={ADMIN_BASE}
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <Suspense fallback={null}>
                <AdminLayout />
              </Suspense>
            </ProtectedRoute>
          }>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="campaigns" element={<AdminCampaigns />} />
          <Route path="campaigns/visitors" element={<AdminVisitorLeads />} />
          <Route path="reviews" element={<AdminReviews key="product" scope="PRODUCT" />} />
          <Route path="reviews/brand" element={<AdminReviews key="brand" scope="BRAND" />} />
          <Route path="contacts" element={<AdminContacts />} />
          <Route path="delivery-boys" element={<AdminDeliveryBoys />} />
          <Route path="delivery-boys/attendance" element={<AdminRiderAttendance />} />
          <Route path="delivery-boys/payouts" element={<AdminRiderPayouts />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* DELIVERY BOY */}
        <Route
          path="/delivery"
          element={
            <ProtectedRoute allowedRoles={["DELIVERY_BOY"]}>
              <DeliveryLayout />
            </ProtectedRoute>
          }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DeliveryDashboard section="overview" />} />
          <Route path="deliveries" element={<DeliveryDashboard section="deliveries" />} />
          <Route path="pickups" element={<DeliveryDashboard section="pickups" />} />
          <Route path="history" element={<DeliveryDashboard section="history" />} />
          <Route path="attendance" element={<DeliveryAttendance />} />
          <Route path="earnings" element={<DeliveryEarnings />} />
          <Route path="settings" element={<DeliverySettings />} />
        </Route>

        {/* USER */}
        <Route
          path="/user"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <UserLayout />
            </ProtectedRoute>
          }>
          <Route path="dashboard" element={<UserDashboard />} />

          {/* CATEGORY → PRODUCTS */}

          <Route path="category/:slug" element={<CategoryProducts />} />

          {/* PRODUCT DETAIL */}
          <Route path="product/:slug" element={<ProductDetail />} />
          {/* CART */}
          <Route path="cart" element={<UserCart />} />

          <Route path="checkout" element={<UserCheckout />} />
          <Route path="orders/:orderNumber" element={<OrderDetail />} />
          <Route path="orders" element={<UserOrders />} />
          <Route path="categories" element={<UserCategories />} />
          <Route path="support" element={<UserContactUs />} />
          <Route path="wallet" element={<UserWallet />} />

          <Route path="profile-setup" element={<ProfileSetupDialog />} />

          <Route path="settings" element={<UserSettings />} />
          <Route path="my-contacts" element={<MyContacts />} />

          {/* future */}
          {/* <Route path="orders" element={<UserOrders />} /> */}
          {/* <Route path="profile" element={<UserProfile />} /> */}
        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <BhogMitraWidget />
    </BrowserRouter>
  );
}
