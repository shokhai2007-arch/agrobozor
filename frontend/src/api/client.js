import WebApp from "@twa-dev/sdk";

// API va rasm URL'larini relative saqlaymiz: dev'da vite proxy backendga yo'naltiradi,
// shuning uchun Mini App istalgan qurilmada (telefon/Telegram Desktop) ishlaydi.
// Produksiyada (Vercel) API URL VITE_API_BASE_URL orqali beriladi — build paytida inline qilinadi.
// Oxiridagi '/' avtomatik olib tashlanadi: aks holda "//api/..." qo'shaloq slash 404 beradi.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `tma ${WebApp.initData}`,
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let detail = "Xatolik yuz berdi";
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch (_) {}
    throw new ApiError(detail, res.status);
  }

  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  get: (path) => request(path, { method: "GET" }),
  post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (path) => request(path, { method: "DELETE" }),

  async uploadImage(file) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/api/products/upload-image`, {
      method: "POST",
      headers: { Authorization: `tma ${WebApp.initData}` },
      body: formData,
    });
    if (!res.ok) throw new ApiError("Rasm yuklashda xatolik", res.status);
    return res.json();
  },
};

export function imageUrl(path) {
  if (!path) return "";
  return path.startsWith("http") ? path : `${API_BASE}${path}`;
}

export { ApiError, API_BASE };
