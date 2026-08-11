import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { fetchMyProducts, deleteProduct } from "../api/products";
import { useTelegram } from "../hooks/useTelegram";
import ProductCard from "../components/ProductCard";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { webApp, haptic } = useTelegram();

  const [me, setMe] = useState(null);
  const [myProducts, setMyProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestingPhone, setRequestingPhone] = useState(false);
  const phoneRequested = useRef(false);

  useEffect(() => {
    Promise.all([api.get("/api/users/me"), fetchMyProducts()])
      .then(([user, products]) => {
        setMe(user);
        setMyProducts(products);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRequestPhone = () => {
    // Takroriy chaqiruv faqat birinchi natijadan keyin mumkin (SDK xatolik beradi)
    if (phoneRequested.current) return;
    phoneRequested.current = true;
    setRequestingPhone(true);

    const finish = () => {
      phoneRequested.current = false;
      setRequestingPhone(false);
    };

    // requestContact ikkinchi argumentda imzolangan kontakt ma'lumotini beradi
    // (event.responseUnsafe.contact.phone_number) — backend hash bilan tekshiradi.
    webApp.requestContact((granted, event) => {
      const phone = event?.responseUnsafe?.contact?.phone_number;
      if (granted && phone) {
        api
          .patch("/api/users/me", {
            phone_number: phone,
            contact_data: event.response,
          })
          .then(setMe)
          .finally(finish);
      } else if (granted) {
        // Eski Telegram klientlarida javob bo'sh bo'ladi: kontakt bot'ga service
        // message sifatida boradi, bot DB'ga yozadi — shuni kuzatamiz.
        let attempts = 0;
        const timer = setInterval(() => {
          attempts += 1;
          api
            .get("/api/users/me")
            .then((user) => {
              if (user.phone_number) {
                clearInterval(timer);
                setMe(user);
                finish();
              } else if (attempts >= 10) {
                clearInterval(timer);
                const manual = prompt("Telefon raqamingizni kiriting (masalan: +998901234567):");
                if (manual) api.patch("/api/users/me", { phone_number: manual }).then(setMe);
                finish();
              }
            })
            .catch(() => {});
        }, 1500);
      } else {
        finish();
      }
    });
  };

  const handleDelete = async (id) => {
    if (!confirm("Bu e'lonni o'chirishni xohlaysizmi?")) return;
    haptic?.impactOccurred("medium");
    await deleteProduct(id);
    setMyProducts((prev) => prev.filter((p) => p.id !== id));
  };

  if (loading) {
    return <div className="p-4 text-center pt-24 text-[var(--tg-hint)]">Yuklanmoqda...</div>;
  }

  return (
    <div className="min-h-screen pb-24 px-4 pt-4">
      <h1 className="font-display font-semibold text-2xl">Profil</h1>

      <div className="bg-[var(--tg-surface)] rounded-card p-4 mt-4">
        <p className="font-medium text-lg">{me?.full_name}</p>
        {me?.username && <p className="text-sm text-[var(--tg-hint)]">@{me.username}</p>}

        <div className="mt-3 pt-3 border-t border-[var(--tg-border)]">
          {me?.phone_number ? (
            <p className="text-sm">📞 {me.phone_number}</p>
          ) : (
            <button
              onClick={handleRequestPhone}
              disabled={requestingPhone}
              className="w-full py-2.5 rounded-xl font-medium text-[var(--tg-button-text)] text-sm"
              style={{ background: "var(--tg-button)" }}
            >
              {requestingPhone ? "Kutilmoqda..." : "📱 Telefon raqamni tasdiqlash"}
            </button>
          )}
        </div>
      </div>

      <h2 className="font-display font-semibold text-lg mt-6 mb-3">Mening e'lonlarim</h2>

      {myProducts.length === 0 ? (
        <div className="text-center py-10 text-[var(--tg-hint)] text-sm">
          Hozircha e'lonlaringiz yo'q
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {myProducts.map((p) => (
            <div key={p.id} className="relative">
              <ProductCard product={p} onClick={() => navigate(`/product/${p.id}`)} />
              <button
                onClick={() => handleDelete(p.id)}
                className="absolute top-2 right-2 bg-black/60 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm z-10"
              >
                🗑
              </button>
              {!p.is_active && (
                <span className="absolute top-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full">
                  Nofaol
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
