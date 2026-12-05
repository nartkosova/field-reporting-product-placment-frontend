import axios from "axios";
import { getToken } from "./authService";
import {
  cacheStoreProducts,
  getCachedStoreProducts,
  isOnline,
} from "../utils/cacheManager";
import {
  PodravkaProduct,
  PodravkaProductWithRanking,
} from "../types/productInterface";

const baseUrl = import.meta.env.VITE_BASE_URL;

const getCompetitorProducts = async (params: {
  category?: string;
  competitor_id?: number;
}) => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/products/competitor`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params,
  });
  return response.data;
};

const getProductsByCategory = async (
  category: string
): Promise<PodravkaProduct[]> => {
  const token = getToken();
  const response = await axios.get(
    `${baseUrl}/api/products/category/${category}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return response.data;
};

const createPodravkaProduct = async (data: PodravkaProduct) => {
  const token = getToken();
  const response = await axios.post(`${baseUrl}/api/products`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

const updatePodravkaProduct = async (
  productId: number,
  data: PodravkaProductWithRanking
) => {
  const token = getToken();
  const response = await axios.put(
    `${baseUrl}/api/products/${productId}`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

const deletePodravkaProduct = async (productId: number) => {
  const token = getToken();
  const response = await axios.delete(`${baseUrl}/api/products/${productId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

const deleteCompetitorProduct = async (productId: number) => {
  const token = getToken();
  const response = await axios.delete(
    `${baseUrl}/api/products/competitor/${productId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

const updateCompetitorProduct = async (
  productId: number,
  data: {
    name: string;
    category: string;
    weight?: number;
    competitor_id: number;
  }
) => {
  const token = getToken();
  const response = await axios.put(
    `${baseUrl}/api/products/competitor/${productId}`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

const createCompetitorProduct = async (data: {
  name: string;
  category: string;
  weight?: number;
  competitor_id: number;
  created_by: number;
}) => {
  const token = getToken();
  const response = await axios.post(
    `${baseUrl}/api/products/competitor`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

const getProducts = async (page?: number, limit?: number) => {
  const token = getToken();

  const params: Record<string, number> = {};
  if (page) params.page = page;
  if (limit) params.limit = limit;

  const response = await axios.get(`${baseUrl}/api/products`, {
    headers: { Authorization: `Bearer ${token}` },
    params: params,
  });

  return response.data;
};
const getProductsByStoreId = async (storeId: number) => {
  const token = getToken();

  const fromCache = () => {
    const cached = getCachedStoreProducts(storeId);
    if (cached) return cached;
    throw new Error(
      "Nuk ka të dhëna të ruajtura për këtë dyqan, lidhuni me internetin për të marrë të dhënat."
    );
  };

  // Online: always fetch so new products show up; the cache is only the
  // offline (or failed-request) fallback.
  if (!isOnline()) return fromCache();

  try {
    const response = await axios.get(
      `${baseUrl}/api/stores/${storeId}/products`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const products = response.data;
    cacheStoreProducts(storeId, products);
    return products;
  } catch (error) {
    if (getCachedStoreProducts(storeId)) return fromCache();
    throw error;
  }
};

const getProductCategories = async () => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/products/categories`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

const getProductsByIdWithRanking = async (
  productId: number
): Promise<PodravkaProductWithRanking | null> => {
  const token = getToken();

  try {
    const response = await axios.get(`${baseUrl}/api/products/${productId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const product = response.data as PodravkaProductWithRanking;

    return {
      ...product,
      year: product.year ?? 2024,
      total_rank: product.total_rank ?? 0,
      category_rank: product.category_rank ?? 0,
      sales_last_year: product.sales_last_year ?? 0,
    };
  } catch (error) {
    console.error("Failed to fetch product with ranking:", error);
    return null;
  }
};

export default {
  getCompetitorProducts,
  getProducts,
  getProductsByStoreId,
  getProductsByIdWithRanking,
  getProductsByCategory,
  createPodravkaProduct,
  updatePodravkaProduct,
  deletePodravkaProduct,
  createCompetitorProduct,
  updateCompetitorProduct,
  deleteCompetitorProduct,
  getProductCategories,
};
