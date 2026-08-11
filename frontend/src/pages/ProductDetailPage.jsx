import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchProduct } from "../api/products";
import { imageUrl } from "../api/client";
import { useTelegram } from "../hooks/useTelegram";

const HARVEST_LABELS = {
  terilgan: "Terilgan",
  shoxida: "Shoxida",
  omborda: "Omborda",
};

function formatPrice(price, currency) {
  if (!price || price === 0) return "Kelishiladi";
  const formatted = new Intl.NumberFormat("uz-UZ").format(price);
  return `${formatted} ${currency === "USD" ? "$" : "so'm"}`;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { webApp, haptic } = useTelegram();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    webApp.BackButton.show();
    const handleBack = () => navigate(-1);
    webApp.BackButton.onClick(handleBack);
    return () => {
      webApp.BackButton.offClick(handleBack);
      webApp.BackButton.hide();
    };
  }, [webApp, navigate]);

  useEffect(() => {
    fetchProduct(id)
      .then(setProduct)
      .catch(() => setError("E'lon topilmadi yoki o'chirilgan"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-4">
        <div className="aspect-square skeleton rounded-card" />
        <div className="h-6 skeleton rounded mt-4 w-3/4" />
        <div className="h-4 skeleton rounded mt-2 w-1/2" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="p-6 text-center pt-24">
        <div className="text-4xl mb-3">😕</div>
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [];
  const phone = product.owner?.phone_number;
  const username = product.owner?.username;

  const handleCall = () => {
    haptic?.impactOccurred("medium");
    window.location.href = `tel:${phone}`;
  };

  const handleTelegramContact = () => {
    haptic?.impactOccurred("medium");
    webApp.openTelegramLink(`https://t.me/${username}`);
  };

  return (
    <div className="pb-28">
      {/* Rasm galereyasi */}
      <div className="relative aspect-square bg-[var(--tg-surface)]">
        {images.length > 0 ? (
          <img src={imageUrl(images[activeImage])} alt={product.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl">
            {product.category?.icon || "🌱"}
          </div>
        )}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(i)}
                className={`w-2 h-2 rounded-full ${i === activeImage ? "bg-white" : "bg-white/40"}`}
              />
            ))}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 px-4 mt-3 overflow-x-auto no-scrollbar">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveImage(i)}
              className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 ${
                i === activeImage ? "border-leaf-500" : "border-transparent"
              }`}
            >
              <img src={imageUrl(img)} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="px-4 mt-4">
        <span className="inline-block bg-harvest-100 text-harvest-600 text-xs font-medium px-2.5 py-1 rounded-full">
          {HARVEST_LABELS[product.status_harvest]}
        </span>

        <h1 className="font-display font-semibold text-2xl mt-2 text-[var(--tg-text)]">{product.title}</h1>

        <p className="text-2xl font-semibold text-[var(--tg-price)] mt-2">
          {formatPrice(product.price, product.currency)}
        </p>

        <div className="flex items-center gap-3 mt-3 text-sm text-[var(--tg-hint)]">
          <span>📦 {product.volume} {product.unit}</span>
          <span>📍 {product.region}, {product.district}</span>
        </div>

        {product.description && (
          <div className="mt-4">
            <h2 className="font-medium text-sm text-[var(--tg-hint)] mb-1">Tavsif</h2>
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{product.description}</p>
          </div>
        )}

        <div className="mt-5 bg-[var(--tg-surface)] rounded-card p-4">
          <h2 className="font-medium text-sm text-[var(--tg-hint)] mb-1">Sotuvchi</h2>
          <p className="font-medium">{product.owner?.full_name}</p>
        </div>
      </div>

      {/* Pastki aloqa tugmalari */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--tg-bg)] border-t border-[var(--tg-border)] p-4 flex gap-3">
        {phone && (
          <button
            onClick={handleCall}
            className="flex-1 py-3 rounded-xl font-medium bg-[var(--tg-surface)] border border-[var(--tg-border)] text-[var(--tg-text)] flex items-center justify-center gap-1.5"
          >
            📞 Qo'ng'iroq
          </button>
        )}
        {username && (
          <button
            onClick={handleTelegramContact}
            className="flex-1 py-3 rounded-xl font-medium text-[var(--tg-button-text)] flex items-center justify-center gap-1.5"
            style={{ background: "var(--tg-button)" }}
          >
            ✈️ Telegram'da yozish
          </button>
        )}
      </div>
    </div>
  );
}
