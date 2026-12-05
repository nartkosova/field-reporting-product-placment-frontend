import axios from "axios";
import { StoreInput } from "../types/storeInterface";
import { getToken } from "./authService";
import { isOnline } from "../utils/cacheManager";
const baseUrl = import.meta.env.VITE_BASE_URL;

const getStoresByUserId = async (userId: number) => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/stores/user/${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

// Only the stores really assigned to the user, for managing assignments.
const getAssignedStores = async (userId: number) => {
  const token = getToken();
  const response = await axios.get(
    `${baseUrl}/api/stores/user/${userId}/assigned`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

const getStoreUsers = async (storeId: number) => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/stores/${storeId}/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

const assignUser = async (storeId: number, userId: number) => {
  const token = getToken();
  const response = await axios.post(
    `${baseUrl}/api/stores/${storeId}/users/${userId}`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

const unassignUser = async (storeId: number, userId: number) => {
  const token = getToken();
  const response = await axios.delete(
    `${baseUrl}/api/stores/${storeId}/users/${userId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

const getStoreById = async (store_id: number) => {
  const token = getToken();

  if (!isOnline()) {
    const local = localStorage.getItem("selectedStore");
    const storeInfo = local ? JSON.parse(local) : null;
    if (storeInfo?.store_id === store_id) {
      console.log("Using cached storeInfo for offline mode");
      return storeInfo;
    }
    throw new Error("Offline and no cached data available for this store");
  }

  const response = await axios.get(`${baseUrl}/api/stores/${store_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return response.data;
};

const getAllStores = async (channel?: string) => {
  const token = getToken();
  const url = new URL(`${baseUrl}/api/stores`, window.location.origin);
  if (channel) url.searchParams.append("channel", channel);

  const response = await axios.get(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });

  return response.data;
};

const getStoresWithUserId = async () => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/stores/user`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

const getVFSStores = async () => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/stores/single/vfs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

const getProexStores = async () => {
  const token = getToken();
  const response = await axios.get(`${baseUrl}/api/stores/single/proex`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const getOtherStoreProducts = async (storeId: number) => {
  const token = getToken();
  const localKey = `store_${storeId}_other_products`;

  const fromCache = () => {
    try {
      const cached = localStorage.getItem(localKey);
      if (cached) return JSON.parse(cached);
    } catch (err) {
      console.warn("Corrupt or unreadable cache:", err);
    }
    throw new Error(
      "Nuk ka të dhëna të ruajtura për produktet shtesë, lidhuni me internetin."
    );
  };

  // Online: always fetch so new products show up; the cache is only the
  // offline (or failed-request) fallback.
  if (!isOnline()) return fromCache();

  try {
    const response = await axios.get(
      `${baseUrl}/api/stores/${storeId}/other-products`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    // 204 for class-A stores (nothing outside their list): store an array.
    const products = Array.isArray(response.data) ? response.data : [];
    localStorage.setItem(localKey, JSON.stringify(products));
    return products;
  } catch (error) {
    if (localStorage.getItem(localKey)) return fromCache();
    throw error;
  }
};

const createStore = async (storeData: StoreInput) => {
  const token = getToken();
  const response = await axios.post(`${baseUrl}/api/stores`, storeData, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

const updateStore = async (store_id: number, storeData: StoreInput) => {
  const token = getToken();
  const response = await axios.put(
    `${baseUrl}/api/stores/${store_id}`,
    storeData,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return response.data;
};

const deleteStore = async (store_id: number) => {
  const token = getToken();
  const response = await axios.delete(`${baseUrl}/api/stores/${store_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export default {
  getStoresByUserId,
  getAssignedStores,
  getStoreUsers,
  assignUser,
  unassignUser,
  getStoreById,
  getAllStores,
  getStoresWithUserId,
  getVFSStores,
  getProexStores,
  getOtherStoreProducts,
  createStore,
  updateStore,
  deleteStore,
};
