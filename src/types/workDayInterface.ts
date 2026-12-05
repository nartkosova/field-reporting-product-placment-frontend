import { WorkEntryType } from "../utils/workEntry";

// Day categories. `working` days get check-in, kilometres and fuel; the rest
// are non-working days. `hidden` ones are supported end to end but not offered
// in pickers yet (business trip and training are not in use).
export const WORK_LOG_STATUS_OPTIONS = [
  { value: "planned_work", label: "Ditë Pune", tone: "work", working: true, hidden: false, badge: "border-emerald-700 bg-emerald-950/60 text-emerald-300" },
  { value: "vacation", label: "Pushim Vjetor", tone: "absence", working: false, hidden: false, badge: "border-sky-700 bg-sky-950/60 text-sky-300" },
  { value: "holiday", label: "Festë Zyrtare", tone: "absence", working: false, hidden: false, badge: "border-violet-700 bg-violet-950/60 text-violet-300" },
  { value: "sick_day", label: "Pushim Mjekësor", tone: "absence", working: false, hidden: false, badge: "border-red-700 bg-red-950/60 text-red-300" },
  { value: "day_off", label: "Ditë e Lirë", tone: "absence", working: false, hidden: false, badge: "border-teal-700 bg-teal-950/60 text-teal-300" },
  { value: "business_trip", label: "Udhëtim Zyrtar", tone: "work", working: true, hidden: true, badge: "border-amber-700 bg-amber-950/60 text-amber-300" },
  { value: "training", label: "Trajnim", tone: "work", working: true, hidden: true, badge: "border-indigo-700 bg-indigo-950/60 text-indigo-300" },
  { value: "other", label: "Tjetër", tone: "absence", working: false, hidden: false, badge: "border-neutral-600 bg-neutral-900 text-neutral-300" },
] as const;

export type WorkLogStatus = (typeof WORK_LOG_STATUS_OPTIONS)[number]["value"];

// Options to offer in selects and filters.
export const VISIBLE_WORK_LOG_STATUS_OPTIONS = WORK_LOG_STATUS_OPTIONS.filter(
  (option) => !option.hidden
);

const STATUS_BY_VALUE = new Map<string, (typeof WORK_LOG_STATUS_OPTIONS)[number]>(
  WORK_LOG_STATUS_OPTIONS.map((option) => [option.value, option])
);

export const getWorkLogStatusLabel = (status: string | null | undefined) =>
  (status && STATUS_BY_VALUE.get(status)?.label) || "Tjetër";

export const isWorkingStatus = (status: string | null | undefined) =>
  STATUS_BY_VALUE.get(status ?? "planned_work")?.working ?? false;

export const getWorkLogStatusBadge = (status: string | null | undefined) =>
  (status && STATUS_BY_VALUE.get(status)?.badge) ||
  "border-neutral-600 bg-neutral-900 text-neutral-300";

export const WORK_ACTIVITY_TYPE_OPTIONS = [
  { value: "ppl", label: "PPL" },
  { value: "photo_report", label: "Raport me Foto" },
  { value: "store_visit", label: "Vizite ne Market" },
] as const;

export type WorkActivityType =
  (typeof WORK_ACTIVITY_TYPE_OPTIONS)[number]["value"];

export interface WorkLogActivityInput {
  activity_type: WorkActivityType;
  planned?: boolean;
  completed?: boolean;
  note?: string | null;
}

export interface WorkLogDayCityInput {
  city_name: string;
  visit_order?: number | null;
  note?: string | null;
}

export interface WorkLogDayInput {
  work_date: string;
  status?: WorkLogStatus;
  plan?: string | null;
  summary?: string | null;
  absence_reason?: string | null;
  start_kilometers?: number | null;
  end_kilometers?: number | null;
  kilometers_driven?: number | null;
  fuel_cost?: number | null;
  fuel_liters?: number | null;
  other_travel_cost?: number | null;
  activities?: WorkLogActivityInput[];
  cities?: WorkLogDayCityInput[];
}

export interface WorkLogActivity extends WorkLogActivityInput {
  work_log_activity_id: number;
  work_log_day_id: number;
  created_at: string;
  updated_at: string;
}

export interface WorkLogDayCity extends WorkLogDayCityInput {
  work_log_day_city_id: number;
  work_log_day_id: number;
  created_at: string;
}

export interface WorkDayStoreVisit {
  store_visit_id: number;
  entry_type: WorkEntryType;
  store_id: number | null;
  store_name: string | null;
  reason: string | null;
  check_in_at: string;
  check_out_at: string | null;
}

export interface WorkLogDay {
  work_log_day_id: number;
  user_id: number;
  user: string;
  role: string;
  work_date: string;
  status: WorkLogStatus;
  plan: string | null;
  summary: string | null;
  absence_reason: string | null;
  start_kilometers: number | null;
  end_kilometers: number | null;
  kilometers_driven: number | null;
  fuel_cost: number | null;
  fuel_liters: number | null;
  other_travel_cost: number | null;
  created_at: string;
  updated_at: string;
  report_photo_count: number;
  podravka_facing_count: number;
  competitor_facing_count: number;
  activity_count?: number;
  city_count?: number;
  activities: WorkLogActivity[];
  cities: WorkLogDayCity[];
  // Missing on days loaded from the offline queue.
  store_visits?: WorkDayStoreVisit[];
}

export type WorkLogDayListItem = Omit<WorkLogDay, "activities" | "cities">;

export interface WorkDayListParams {
  user_id?: number;
  start_date?: string;
  end_date?: string;
  status?: WorkLogStatus;
}

export interface LatestWorkDayKilometers {
  work_log_day_id: number;
  work_date: string;
  start_kilometers: number | null;
  end_kilometers: number | null;
}

export interface ActiveWorkDaySelection {
  user_id: number;
  work_log_day_id: number | null;
  work_date: string;
  status: WorkLogStatus;
  selected_at: string;
}
