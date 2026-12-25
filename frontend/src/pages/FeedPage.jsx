import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { fetchProducts, fetchCategories } from "../api/products";
import ProductCard from "../components/ProductCard";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import FilterSheet from "../components/FilterSheet";
import StatsStrip from "../components/StatsStrip";
import { useTelegram } from "../hooks/useTelegram";

export default function FeedPage() {
  const navigate = useNavigate();
  const { haptic } = useTelegram();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState(undefined);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  const loadProducts = useCallback(async (targetPage, currentFilters) => {
    const isFirstPage = targetPage === 1;
    isFirstPage ? setLoading(true) : setLoadingMore(true);
    try {
      const data = await fetchProducts({ ...currentFilters, page: targetPage, page_size: 12 });
      setProducts((prev) => (isFirstPage ? data.items : [...prev, ...data.items]));
      setTotalPages(data.total_pages);
      setPage(targetPage);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const merged = { ...filters, category_id: activeCategoryId, search: search || undefined };
    loadProducts(1, merged);
  }, [filters, activeCategoryId, search, loadProducts]);

  const handleApplyFilters = (newFilters) => {
    haptic?.impactOccurred("light");
    setFilters(newFilters);
    setActiveCategoryId(newFilters.category_id);
  };

  const handleLoadMore = () => {
    if (page < totalPages && !loadingMore) {
      loadProducts(page + 1, { ...filters, category_id: activeCategoryId, search: search || undefined });
    }
  };

  const activeFilterCount = Object.values(filters).filter((v) => v !== undefined && v !== "").length;

  return (
    <div className="min-h-screen pb-28">
      {/* Hero sarlavha */}
      <section className="px-4 pt-5 pb-5 rounded-b-[28px] text-white bg-gradient-to-br from-leaf-700 via-leaf-600 to-leaf-500">
        <p className="text-[11px] uppercase tracking-[0.14em] text-white/75 font-medium">Fermerdan to'g'ridan-to'g'ri</p>
        <h1 className="font-display font-semibold text-[28px] leading-tight mt-1">AgroBozor</h1>
        <p className="text-sm text-white/85 mt-1">Dalada yetishtirilgan mahsulotlar, sizga to'g'ridan-to'g'ri</p>
        <StatsStrip />
      </section>

      {/* Qidiruv va kategoriyalar */}
      <header className="px-4 pt-3 pb-2 sticky top-0 z-30 bg-[var(--tg-bg)]/95 backdrop-blur">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mahsulot qidirish..."
              className="w-full bg-[var(--tg-surface)] rounded-xl pl-3 pr-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
            />
          </div>
          <button
            onClick={() => setFilterOpen(true)}
            className="relative bg-[var(--tg-surface)] rounded-xl px-4 py-2.5 border border-[var(--tg-border)] font-medium text-sm"
          >
            Filtr
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-tomato-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Kategoriya chip'lari */}
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          <CategoryChip
            active={!activeCategoryId}
            onClick={() => setActiveCategoryId(undefined)}
            label="Barchasi"
            icon="🧺"
          />
          {categories.map((cat) => (
            <CategoryChip
              key={cat.id}
              active={activeCategoryId === cat.id}
              onClick={() => setActiveCategoryId(cat.id)}
              label={cat.name}
              icon={cat.icon}
            />
          ))}
        </div>
      </header>

      {/* Tasma */}
      <main className="px-4 mt-3">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onClick={() => navigate(`/product/${p.id}`)} />
              ))}
            </div>
            {page < totalPages && (
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="w-full mt-4 py-3 rounded-xl font-medium bg-[var(--tg-surface)] border border-[var(--tg-border)] text-[var(--tg-text)]"
              >
                {loadingMore ? "Yuklanmoqda..." : "Yana yuklash"}
              </button>
            )}
          </>
        )}
      </main>

      {/* Floating action button */}
      <button
        onClick={() => navigate("/create")}
        className="fixed bottom-20 right-4 z-40 rounded-full shadow-lg px-5 py-3.5 font-medium text-[var(--tg-button-text)] flex items-center gap-2"
        style={{ background: "var(--tg-button)" }}
      >
        <span className="text-lg leading-none">+</span> E'lon berish
      </button>

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        categories={categories}
        filters={filters}
        onApply={handleApplyFilters}
      />
    </div>
  );
}

function CategoryChip({ active, onClick, label, icon }) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium border transition-colors ${
        active ? "bg-leaf-500 text-white border-leaf-500" : "bg-[var(--tg-surface)] text-[var(--tg-text)] border-[var(--tg-border)]"
      }`}
    >
      <span>{icon}</span>
      {label}
    </button>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-3">🌾</div>
      <p className="font-display font-medium text-lg">Hech narsa topilmadi</p>
      <p className="text-sm text-[var(--tg-hint)] mt-1">Filtrlarni o'zgartirib ko'ring</p>
    </div>
  );
}
