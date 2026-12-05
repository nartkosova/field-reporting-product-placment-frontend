export interface MissingCheckPayload {
  batch_id: string;
  store_id: number;
  category: string;
  checked_at: string;
  work_log_day_id?: number;
  work_date?: string;
  items: Array<{ product_id: number; is_low: boolean }>;
}

export interface MissingThresholds {
  default: number;
  categories: Record<string, number>;
  products: Record<string, number>;
}

export interface MissingReportRow {
  store_id: number;
  store_name: string;
  store_code: string;
  product_id: number;
  product_name: string;
  podravka_code: string;
  category: string;
  product_category: string;
  streak: number;
  threshold: number;
  check_count: number;
  first_low_at: string | null;
  last_checked_at: string;
  last_user_id: number;
  last_user: string;
}

export interface MissingReportResponse {
  data: MissingReportRow[];
  thresholds: MissingThresholds;
  summary: { flagged: number; watching: number; stores: number };
}

export interface StoreMissingStatus {
  product_id: number;
  streak: number;
  threshold: number;
  last_checked_at: string;
}

export interface MissingCheckSummary {
  check_id: number;
  store_id: number;
  store_name: string;
  category: string;
  checked_at: string;
  item_count: number;
  low_count: number;
}

export interface MissingCheckDetail {
  check_id: number;
  store_id: number;
  store_name: string;
  category: string;
  checked_at: string;
  items: Array<{
    product_id: number;
    is_low: boolean;
    name: string;
    category: string;
    product_category: string;
  }>;
}
