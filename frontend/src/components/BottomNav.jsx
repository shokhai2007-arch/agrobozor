import { useLocation, useNavigate } from "react-router-dom";

const HomeIcon = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5.5 10v9.5h13V10" />
    <path d="M10 19.5v-5h4v5" />
  </svg>
);
const UserIcon = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
  </svg>
);

const TABS = [
  { path: "/", icon: HomeIcon, label: "Bosh sahifa" },
  { path: "/profile", icon: UserIcon, label: "Profil" },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  // Detail va create sahifalarida pastki navigatsiyani yashiramiz
  if (location.pathname.startsWith("/product/") || location.pathname === "/create") {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[var(--tg-surface)]/95 backdrop-blur border-t border-[var(--tg-border)] flex z-40 pb-[env(safe-area-inset-bottom)]">
      {TABS.map((tab) => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            aria-current={active ? "page" : undefined}
            className={`flex-1 pt-2 pb-2.5 flex flex-col items-center gap-0.5 transition-colors ${
              active ? "text-[var(--tg-price)]" : "text-[var(--tg-hint)]"
            }`}
          >
            <span className={`px-4 py-0.5 rounded-full transition-colors ${active ? "bg-leaf-500/15" : ""}`}>{tab.icon}</span>
            <span className="text-[11px] font-medium">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
