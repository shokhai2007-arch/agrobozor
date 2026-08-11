import { useState, useEffect } from "react";
import { REGION_NAMES, REGIONS } from "../data/regions";

const HARVEST_OPTIONS = [
  { value: "", label: "Barchasi" },
  { value: "terilgan", label: "Terilgan" },
  { value: "shoxida", label: "Shoxida" },
  { value: "omborda", label: "Omborda" },
];

export default function FilterSheet({ open, onClose, categories, filters, onApply }) {
  const [local, setLocal] = useState(filters);

  useEffect(() => {
    if (open) setLocal(filters);
  }, [open, filters]);

  if (!open) return null;

  const districts = local.region ? REGIONS[local.region] || [] : [];

  const update = (patch) => setLocal((prev) => ({ ...prev, ...patch }));

  const handleApply = () => {
    onApply(local);
    onClose();
  };

  const handleReset = () => {
    const cleared = {};
    onApply(cleared);
    setLocal(cleared);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full bg-[var(--tg-bg)] rounded-t-3xl max-h-[85vh] overflow-y-auto pb-6 animate-[slideUp_0.25s_ease-out]">
        <div className="sticky top-0 bg-[var(--tg-bg)] pt-3 pb-2 px-4 border-b border-[var(--tg-border)]">
          <div className="w-10 h-1 bg-[var(--tg-step)] rounded-full mx-auto mb-3" />
          <h2 className="font-display font-semibold text-lg">Filtrlash</h2>
        </div>

        <div className="p-4 space-y-6">
          {/* Kategoriya */}
          <section>
            <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Kategoriya</h3>
            <div className="flex flex-wrap gap-2">
              <Chip
                active={!local.category_id}
                onClick={() => update({ category_id: undefined })}
              >
                Barchasi
              </Chip>
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  active={local.category_id === cat.id}
                  onClick={() => update({ category_id: cat.id })}
                >
                  {cat.icon} {cat.name}
                </Chip>
              ))}
            </div>
          </section>

          {/* Hudud */}
          <section>
            <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Viloyat</h3>
            <select
              value={local.region || ""}
              onChange={(e) => update({ region: e.target.value || undefined, district: undefined })}
              className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
            >
              <option value="">Barcha viloyatlar</option>
              {REGION_NAMES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </section>

          {local.region && (
            <section>
              <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Tuman</h3>
              <select
                value={local.district || ""}
                onChange={(e) => update({ district: e.target.value || undefined })}
                className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
              >
                <option value="">Barcha tumanlar</option>
                {districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </section>
          )}

          {/* Terim holati */}
          <section>
            <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Terim holati</h3>
            <div className="flex gap-2">
              {HARVEST_OPTIONS.map((opt) => (
                <Chip
                  key={opt.value}
                  active={(local.status_harvest || "") === opt.value}
                  onClick={() => update({ status_harvest: opt.value || undefined })}
                >
                  {opt.label}
                </Chip>
              ))}
            </div>
          </section>

          {/* Narx oralig'i */}
          <section>
            <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Narx oralig'i (so'm)</h3>
            <div className="flex gap-3">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Dan"
                value={local.min_price ?? ""}
                onChange={(e) => update({ min_price: e.target.value ? Number(e.target.value) : undefined })}
                className="w-1/2 bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="Gacha"
                value={local.max_price ?? ""}
                onChange={(e) => update({ max_price: e.target.value ? Number(e.target.value) : undefined })}
                className="w-1/2 bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
              />
            </div>
          </section>

          {/* Hajm oralig'i */}
          <section>
            <h3 className="text-sm font-medium text-[var(--tg-hint)] mb-2">Hajm oralig'i</h3>
            <div className="flex gap-3">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Dan"
                value={local.min_volume ?? ""}
                onChange={(e) => update({ min_volume: e.target.value ? Number(e.target.value) : undefined })}
                className="w-1/2 bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="Gacha"
                value={local.max_volume ?? ""}
                onChange={(e) => update({ max_volume: e.target.value ? Number(e.target.value) : undefined })}
                className="w-1/2 bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
              />
            </div>
          </section>
        </div>

        <div className="px-4 flex gap-3 sticky bottom-0 pt-2">
          <button
            onClick={handleReset}
            className="flex-1 py-3 rounded-xl font-medium bg-[var(--tg-surface)] border border-[var(--tg-border)] text-[var(--tg-text)]"
          >
            Tozalash
          </button>
          <button
            onClick={handleApply}
            className="flex-1 py-3 rounded-xl font-medium text-[var(--tg-button-text)]"
            style={{ background: "var(--tg-button)" }}
          >
            Qo'llash
          </button>
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
        active
          ? "bg-leaf-500 text-white border-leaf-500"
          : "bg-[var(--tg-surface)] text-[var(--tg-text)] border-[var(--tg-border)]"
      }`}
    >
      {children}
    </button>
  );
}
