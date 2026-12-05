import axios from "axios";
import { getToken } from "./authService";
import {
  MissingCheckDetail,
  MissingCheckSummary,
  MissingCheckPayload,
  MissingReportResponse,
  MissingThresholds,
  StoreMissingStatus,
} from "../types/missingInterface";

const baseUrl = import.meta.env.VITE_BASE_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${getToken()}` },
});

const createCheck = async (payload: MissingCheckPayload) => {
  const response = await axios.post(`${baseUrl}/api/missing/checks`, payload, authHeaders());
  return response.data as { check_id: number; duplicate: boolean };
};

const getStoreStatus = async (storeId: number, category: string): Promise<StoreMissingStatus[]> => {
  const response = await axios.get(`${baseUrl}/api/missing/store-status`, {
    ...authHeaders(),
    params: { store_id: storeId, category },
  });
  return response.data;
};

const getReport = async (params: {
  store_id?: string[];
  category?: string[];
  include_below?: boolean;
}): Promise<MissingReportResponse> => {
  const response = await axios.get(`${baseUrl}/api/missing/report`, {
    ...authHeaders(),
    params,
  });
  return response.data;
};

const getThresholds = async (): Promise<MissingThresholds> => {
  const response = await axios.get(`${baseUrl}/api/missing/thresholds`, authHeaders());
  return response.data;
};

// threshold `null` removes a category/product override.
const setThreshold = async (
  scope: "default" | "category" | "product",
  key: string | number | null,
  threshold: number | null
): Promise<MissingThresholds> => {
  const response = await axios.put(
    `${baseUrl}/api/missing/thresholds`,
    { scope, key, threshold },
    authHeaders()
  );
  return response.data;
};

const listChecks = async (offset: number, limit: number): Promise<MissingCheckSummary[]> => {
  const response = await axios.get(`${baseUrl}/api/missing/checks`, {
    ...authHeaders(),
    params: { offset, limit },
  });
  return response.data;
};

const getCheck = async (checkId: number): Promise<MissingCheckDetail> => {
  const response = await axios.get(`${baseUrl}/api/missing/checks/${checkId}`, authHeaders());
  return response.data;
};

const updateCheck = async (
  checkId: number,
  items: Array<{ product_id: number; is_low: boolean }>
): Promise<MissingCheckDetail> => {
  const response = await axios.put(
    `${baseUrl}/api/missing/checks/${checkId}`,
    { items },
    authHeaders()
  );
  return response.data;
};

const deleteCheck = async (checkId: number) => {
  await axios.delete(`${baseUrl}/api/missing/checks/${checkId}`, authHeaders());
};

export default {
  listChecks,
  getCheck,
  updateCheck,
  deleteCheck,
  createCheck, getStoreStatus, getReport, getThresholds, setThreshold };
