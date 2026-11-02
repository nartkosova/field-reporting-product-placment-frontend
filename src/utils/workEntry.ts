export const REASON_MAX_LENGTH = 500;

export const WORK_ENTRY_TYPE_OPTIONS = [
  { value: "market", label: "Market" },
  { value: "other_work", label: "Punë tjetër" },
  { value: "private_work", label: "Punë private" },
] as const;

export type WorkEntryType = (typeof WORK_ENTRY_TYPE_OPTIONS)[number]["value"];

export interface WorkEntryPayload {
  entry_type: WorkEntryType;
  store_id?: number;
  reason?: string | null;
}

export const getEntryTypeLabel = (type: WorkEntryType) =>
  WORK_ENTRY_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type;

// What a row shows as its name: the market, or the type when it has none.
export const getEntryTitle = (entry: {
  entry_type: WorkEntryType;
  store_name: string | null;
}) => entry.store_name ?? getEntryTypeLabel(entry.entry_type);

// Sends only the fields that belong to the chosen type, so a market picked
// earlier or a reason typed before switching type never reaches the server.
export const buildWorkEntryPayload = (
  type: WorkEntryType,
  storeId: number | null,
  reason: string,
): WorkEntryPayload => {
  if (type === "market") {
    return { entry_type: type, store_id: storeId ?? undefined };
  }

  return { entry_type: type, reason: reason.trim() || null };
};
