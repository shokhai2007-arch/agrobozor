import { imageUrl } from "../api/client";

const HARVEST_LABELS = {
  terilgan: { text: "Terilgan", color: "bg-leaf-500" },
  shoxida: { text: "Shoxida", color: "bg-harvest-600" },
  omborda: { text: "Omborda", color: "bg-clay-500" },
};

function formatPrice(price, currency) {
  if (!price || price === 0) return "Kelishiladi";
  const formatted = new Intl.NumberFormat("uz-UZ").format(price);
  return `${formatted} ${currency === "USD" ? "$" : "so'm"}`;
}

export default function ProductCard({ product, onClick }) {
  const harvest = HARVEST_LABELS[product.status_harvest] || {};
  const cover = product.images?.[0];

  return (
    <button
      onClick={onClick}
      className="text-left bg-[var(--tg-surface)] rounded-card overflow-hidden border border-[var(--tg-border)] shadow-[0_2px_10px_rgba(51,79,31,0.07)] active:scale-[0.98] transition-transform w-full"
    >
      <div className="relative aspect-[4/3] bg-[var(--tg-surface)]">
        {cover ? (
          <img
            src={imageUrl(cover)}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">
            {product.category?.icon || "🌱"}
          </div>
        )}
        {harvest.text && (
          <span className={`absolute top-2 left-2 ${harvest.color} text-white text-[11px] font-medium px-2 py-0.5 rounded-full`}>
            {harvest.text}
          </span>
        )}
      </div>

      <div className="p-3">
        <h3 className="font-display font-semibold text-[15px] leading-tight text-[var(--tg-text)] line-clamp-2">
          {product.title}
        </h3>
        <p className="text-xs text-[var(--tg-hint)] mt-1">
          {product.volume} {product.unit} &middot; {product.district}
        </p>
        <p className="mt-2 font-display font-semibold text-[16px] text-[var(--tg-price)]">
          {formatPrice(product.price, product.currency)}
        </p>
      </div>
    </button>
  );
}
