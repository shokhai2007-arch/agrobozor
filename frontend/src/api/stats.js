import { api } from "./client";

// Statistika xatosi foydalanuvchi tajribasini buzmasligi kerak — jim yutiladi
export function trackEvent(event_type, product_id) {
  return api.post("/api/stats/event", { event_type, product_id }).catch(() => {});
}

export function fetchStatsSummary() {
  return api.get("/api/stats/summary");
}
