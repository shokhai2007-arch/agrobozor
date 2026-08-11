import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCategories, createProduct } from "../api/products";
import { api, imageUrl } from "../api/client";
import { useTelegram } from "../hooks/useTelegram";
import { REGION_NAMES, REGIONS } from "../data/regions";

const STEPS = ["Kategoriya", "Tafsilotlar", "Hudud", "Rasmlar"];
const UNITS = [
  { value: "kg", label: "Kilogramm" },
  { value: "tonna", label: "Tonna" },
  { value: "qop", label: "Qop" },
  { value: "dona", label: "Dona" },
];
const HARVEST_STATUSES = [
  { value: "terilgan", label: "Terilgan", icon: "✅" },
  { value: "shoxida", label: "Shoxida", icon: "🌳" },
  { value: "omborda", label: "Omborda", icon: "🏚️" },
];

const initialForm = {
  category_id: null,
  title: "",
  description: "",
  volume: "",
  unit: "kg",
  price: "",
  currency: "UZS",
  status_harvest: "terilgan",
  region: "",
  district: "",
  images: [],
};

export default function CreateProductPage() {
  const navigate = useNavigate();
  const { webApp, haptic, user } = useTelegram();

  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [phoneConfirmed, setPhoneConfirmed] = useState(false);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    webApp.BackButton.show();
    const handleBack = () => (step === 0 ? navigate(-1) : setStep((s) => s - 1));
    webApp.BackButton.onClick(handleBack);
    return () => {
      webApp.BackButton.offClick(handleBack);
      webApp.BackButton.hide();
    };
  }, [webApp, navigate, step]);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const validateStep = () => {
    const e = {};
    if (step === 0 && !form.category_id) e.category_id = "Kategoriyani tanlang";
    if (step === 1) {
      if (!form.title || form.title.trim().length < 2) e.title = "Nomni kiriting (kamida 2 belgi)";
      if (!form.volume || Number(form.volume) <= 0) e.volume = "Hajmni kiriting";
    }
    if (step === 2) {
      if (!form.region) e.region = "Viloyatni tanlang";
      if (!form.district) e.district = "Tumanni tanlang";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) {
      haptic?.notificationOccurred("error");
      return;
    }
    haptic?.impactOccurred("light");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleBackStep = () => setStep((s) => Math.max(s - 1, 0));

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (form.images.length + files.length > 5) {
      alert("Maksimal 5 ta rasm yuklash mumkin");
      return;
    }
    setUploading(true);
    try {
      for (const file of files) {
        const { url } = await api.uploadImage(file);
        update({ images: [...form.images, url] });
      }
    } catch (err) {
      alert(err.message || "Rasm yuklashda xatolik");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeImage = (idx) => {
    update({ images: form.images.filter((_, i) => i !== idx) });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        volume: Number(form.volume),
        price: form.price ? Number(form.price) : 0,
      };
      const product = await createProduct(payload);
      haptic?.notificationOccurred("success");
      navigate(`/product/${product.id}`, { replace: true });
    } catch (err) {
      haptic?.notificationOccurred("error");
      alert(err.message || "E'lon joylashda xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  };

  const districts = form.region ? REGIONS[form.region] || [] : [];

  return (
    <div className="min-h-screen pb-28">
      {/* Progress */}
      <div className="px-4 pt-4">
        <div className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-leaf-500" : "bg-[var(--tg-step)]"}`}
            />
          ))}
        </div>
        <p className="text-xs text-[var(--tg-hint)] mt-2">
          {step + 1}/{STEPS.length} — {STEPS[step]}
        </p>
      </div>

      <div className="px-4 mt-5">
        {step === 0 && (
          <StepCategory
            categories={categories}
            selected={form.category_id}
            onSelect={(id) => update({ category_id: id })}
            error={errors.category_id}
          />
        )}

        {step === 1 && (
          <StepDetails form={form} update={update} errors={errors} />
        )}

        {step === 2 && (
          <StepRegion
            form={form}
            update={update}
            errors={errors}
            districts={districts}
            phoneConfirmed={phoneConfirmed}
            setPhoneConfirmed={setPhoneConfirmed}
            telegramPhone={user?.id}
          />
        )}

        {step === 3 && (
          <StepImages
            images={form.images}
            onUpload={handleImageUpload}
            onRemove={removeImage}
            uploading={uploading}
          />
        )}
      </div>

      {/* Pastki navigatsiya */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--tg-bg)] border-t border-[var(--tg-border)] p-4 flex gap-3">
        {step > 0 && (
          <button
            onClick={handleBackStep}
            className="flex-1 py-3 rounded-xl font-medium bg-[var(--tg-surface)] border border-[var(--tg-border)] text-[var(--tg-text)]"
          >
            Orqaga
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button
            onClick={handleNext}
            className="flex-1 py-3 rounded-xl font-medium text-[var(--tg-button-text)]"
            style={{ background: "var(--tg-button)" }}
          >
            Keyingisi
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 py-3 rounded-xl font-medium text-[var(--tg-button-text)] disabled:opacity-60"
            style={{ background: "var(--tg-button)" }}
          >
            {submitting ? "Joylanmoqda..." : "E'lonni joylash"}
          </button>
        )}
      </div>
    </div>
  );
}

function StepCategory({ categories, selected, onSelect, error }) {
  return (
    <div>
      <h2 className="font-display font-semibold text-xl mb-1">Kategoriyani tanlang</h2>
      <p className="text-sm text-[var(--tg-hint)] mb-4">Mahsulotingiz qaysi turga tegishli?</p>
      <div className="grid grid-cols-2 gap-3">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className={`p-4 rounded-card border-2 flex flex-col items-center gap-2 ${
              selected === cat.id ? "border-leaf-500 bg-leaf-500/5" : "border-transparent bg-[var(--tg-surface)]"
            }`}
          >
            <span className="text-3xl">{cat.icon}</span>
            <span className="font-medium text-sm">{cat.name}</span>
          </button>
        ))}
      </div>
      {error && <p className="text-tomato-500 text-sm mt-3">{error}</p>}
    </div>
  );
}

function StepDetails({ form, update, errors }) {
  return (
    <div className="space-y-4">
      <h2 className="font-display font-semibold text-xl mb-1">Mahsulot tafsilotlari</h2>

      <Field label="Mahsulot nomi" error={errors.title}>
        <input
          value={form.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="Masalan: Fuji olmasi"
          className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
        />
      </Field>

      <Field label="Tavsif (ixtiyoriy)">
        <textarea
          value={form.description}
          onChange={(e) => update({ description: e.target.value })}
          placeholder="Mahsulot haqida qo'shimcha ma'lumot..."
          rows={3}
          className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)] resize-none"
        />
      </Field>

      <div className="flex gap-3">
        <Field label="Hajmi" error={errors.volume} className="flex-1">
          <input
            type="number"
            inputMode="decimal"
            value={form.volume}
            onChange={(e) => update({ volume: e.target.value })}
            placeholder="0"
            className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
          />
        </Field>
        <Field label="Birligi" className="flex-1">
          <select
            value={form.unit}
            onChange={(e) => update({ unit: e.target.value })}
            className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
          >
            {UNITS.map((u) => (
              <option key={u.value} value={u.value}>{u.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex gap-3">
        <Field label="Narxi (bo'sh = Kelishiladi)" className="flex-1">
          <input
            type="number"
            inputMode="decimal"
            value={form.price}
            onChange={(e) => update({ price: e.target.value })}
            placeholder="0"
            className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
          />
        </Field>
        <Field label="Valyuta" className="w-28">
          <select
            value={form.currency}
            onChange={(e) => update({ currency: e.target.value })}
            className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
          >
            <option value="UZS">so'm</option>
            <option value="USD">USD</option>
          </select>
        </Field>
      </div>

      <Field label="Terim holati">
        <div className="flex gap-2">
          {HARVEST_STATUSES.map((h) => (
            <button
              key={h.value}
              onClick={() => update({ status_harvest: h.value })}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border ${
                form.status_harvest === h.value
                  ? "bg-leaf-500 text-white border-leaf-500"
                  : "bg-[var(--tg-surface)] border-[var(--tg-border)]"
              }`}
            >
              {h.icon} {h.label}
            </button>
          ))}
        </div>
      </Field>
    </div>
  );
}

function StepRegion({ form, update, errors, districts }) {
  return (
    <div className="space-y-4">
      <h2 className="font-display font-semibold text-xl mb-1">Joylashuv va aloqa</h2>

      <Field label="Viloyat" error={errors.region}>
        <select
          value={form.region}
          onChange={(e) => update({ region: e.target.value, district: "" })}
          className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
        >
          <option value="">Tanlang</option>
          {REGION_NAMES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </Field>

      {form.region && (
        <Field label="Tuman" error={errors.district}>
          <select
            value={form.district}
            onChange={(e) => update({ district: e.target.value })}
            className="w-full bg-[var(--tg-surface)] rounded-xl px-3 py-2.5 text-[15px] border border-[var(--tg-border)]"
          >
            <option value="">Tanlang</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>
      )}

      <div className="bg-harvest-100 rounded-card p-3 text-sm text-harvest-600">
        💡 Telefon raqamingiz va Telegram foydalanuvchi nomingiz xaridorlarga
        avtomatik ko'rsatiladi (profilingizdan olinadi).
      </div>
    </div>
  );
}

function StepImages({ images, onUpload, onRemove, uploading }) {
  return (
    <div>
      <h2 className="font-display font-semibold text-xl mb-1">Rasmlar</h2>
      <p className="text-sm text-[var(--tg-hint)] mb-4">Kamida 1 ta, maksimal 5 ta rasm yuklang</p>

      <div className="grid grid-cols-3 gap-2">
        {images.map((img, i) => (
          <div key={i} className="relative aspect-square rounded-xl overflow-hidden">
            <img src={imageUrl(img)} alt="" className="w-full h-full object-cover" />
            <button
              onClick={() => onRemove(i)}
              className="absolute top-1 right-1 bg-black/60 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm"
            >
              ✕
            </button>
          </div>
        ))}
        {images.length < 5 && (
          <label className="aspect-square rounded-xl border-2 border-dashed border-[var(--tg-border)] flex items-center justify-center cursor-pointer bg-[var(--tg-surface)]">
            {uploading ? (
              <span className="text-xs text-[var(--tg-hint)]">Yuklanmoqda...</span>
            ) : (
              <span className="text-3xl text-[var(--tg-overlay-icon)]">+</span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={onUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
}

function Field({ label, error, children, className = "" }) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-[var(--tg-hint)] mb-1.5">{label}</label>
      {children}
      {error && <p className="text-tomato-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
