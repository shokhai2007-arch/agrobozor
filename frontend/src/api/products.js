import { api } from "./client";

export function fetchProducts(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });
  return api.get(`/api/products?${params.toString()}`);
}

export function fetchProduct(id) {
  return api.get(`/api/products/${id}`);
}

export function fetchMyProducts() {
  return api.get(`/api/products/my`);
}

export function createProduct(data) {
  return api.post(`/api/products`, data);
}

export function updateProduct(id, data) {
  return api.patch(`/api/products/${id}`, data);
}

export function deleteProduct(id) {
  return api.delete(`/api/products/${id}`);
}

export function fetchCategories() {
  return api.get(`/api/categories`);
}
