import { useLocation, useNavigate } from "react-router-dom";

const TABS = [
  { path: "/", icon: "🏠", label: "Bosh sahifa" },
  { path: "/profile", icon: "👤", label: "Profil" },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  // Detail va create sahifalarida pastki navigatsiyani yashiramiz
  if (location.pathname.startsWith("/product/") || location.pathname === "/create") {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[var(--tg-surface)] border-t border-[var(--tg-border)] flex z-40">
      {TABS.map((tab) => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className="flex-1 py-2.5 flex flex-col items-center gap-0.5"
          >
            <span className={`text-xl ${active ? "" : "opacity-50"}`}>{tab.icon}</span>
            <span className={`text-[11px] font-medium ${active ? "text-[var(--tg-price)]" : "text-[var(--tg-hint)]"}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
