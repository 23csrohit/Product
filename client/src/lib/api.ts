import { apiRequest } from "./queryClient";
import type { Product, InsertProduct, InventoryHistory } from "@shared/schema";

export const api = {
  // Products
  getProducts: async (params?: { search?: string; category?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.category) searchParams.set('category', params.category);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    
    const url = `/api/products${searchParams.toString() ? '?' + searchParams.toString() : ''}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch products');
    return response.json();
  },

  searchProducts: async (name: string) => {
    const response = await fetch(`/api/products/search?name=${encodeURIComponent(name)}`);
    if (!response.ok) throw new Error('Failed to search products');
    return response.json();
  },

  createProduct: async (product: InsertProduct) => {
    const response = await apiRequest('POST', '/api/products', product);
    return response.json();
  },

  updateProduct: async (id: string, updates: Partial<InsertProduct>) => {
    const response = await apiRequest('PUT', `/api/products/${id}`, updates);
    return response.json();
  },

  deleteProduct: async (id: string) => {
    const response = await apiRequest('DELETE', `/api/products/${id}`);
    return response.json();
  },

  importProducts: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('/api/products/import', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) throw new Error('Failed to import products');
    return response.json();
  },

  exportProducts: async () => {
    const response = await fetch('/api/products/export');
    if (!response.ok) throw new Error('Failed to export products');
    return response.blob();
  },

  getInventoryHistory: async (productId: string) => {
    const response = await fetch(`/api/products/${productId}/history`);
    if (!response.ok) throw new Error('Failed to fetch inventory history');
    return response.json();
  },
};
