import { Routes, Route, useLocation } from "react-router-dom";
import FeedPage from "./pages/FeedPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import CreateProductPage from "./pages/CreateProductPage";
import ProfilePage from "./pages/ProfilePage";
import BottomNav from "./components/BottomNav";
import { useTelegram } from "./hooks/useTelegram";
import { useEffect } from "react";
import { trackEvent } from "./api/stats";

export default function App() {
  useTelegram(); // theme va ready() ni ilova boshida ishga tushiradi

  const location = useLocation();

  useEffect(() => {
    trackEvent("app_open");
  }, []);

  // E'lon sahifasi ochilganda ko'rish hisoblanadi
  useEffect(() => {
    const m = location.pathname.match(/^\/product\/(\d+)$/);
    if (m) trackEvent("product_view", Number(m[1]));
  }, [location.pathname]);

  return (
    <>
      <Routes>
        <Route path="/" element={<FeedPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/create" element={<CreateProductPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
      <BottomNav />
    </>
  );
}
