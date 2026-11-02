import { getEntryTypeLabel, WorkEntryType } from "../../utils/workEntry";

const BADGE_STYLES: Record<Exclude<WorkEntryType, "market">, string> = {
  other_work: "border-violet-800 bg-violet-950/60 text-violet-200",
  private_work: "border-teal-800 bg-teal-950/60 text-teal-200",
};

// Market visits are identified by their store name, so they have no badge.
export const EntryTypeBadge = ({ type }: { type: WorkEntryType }) =>
  type === "market" ? null : (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${BADGE_STYLES[type]}`}
    >
      {getEntryTypeLabel(type)}
    </span>
  );
