import { useEffect, useState } from "react";
import { fetchStatsSummary } from "../api/stats";

const nf = new Intl.NumberFormat("uz-UZ");

export default function StatsStrip() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchStatsSummary().then(setStats).catch(() => {});
  }, []);

  if (!stats) return null;

  const items = [
    { value: stats.products, label: "e'lon" },
    { value: stats.users, label: "foydalanuvchi" },
    { value: stats.week.product_view, label: "ko'rish (7 kun)" },
  ];

  return (
    <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Platforma statistikasi">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-xl bg-white/15 backdrop-blur-sm px-2 py-2 text-center"
        >
          <div className="font-display font-semibold text-lg leading-none text-white">{nf.format(it.value)}</div>
          <div className="text-[10px] mt-1 text-white/80 leading-tight">{it.label}</div>
        </div>
      ))}
    </div>
  );
}
