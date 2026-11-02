import { describe, expect, it } from "vitest";
import { withDerivedStoreVisits } from "./attendance";

const market = {
  entry_type: "market" as const,
  store_name: "Viva Fresh",
  check_in_at: "2026-11-02T08:00:00Z",
  check_out_at: "2026-11-02T08:30:00Z",
};
const otherWork = { ...market, entry_type: "other_work" as const, store_name: null };

const plannedVisit = {
  activity_type: "store_visit",
  planned: true,
  completed: false,
  note: null,
};

describe("withDerivedStoreVisits", () => {
  it("does not complete a market visit from an entry without a market", () => {
    const [activity] = withDerivedStoreVisits([plannedVisit], [otherWork]);
    expect(activity.completed).toBe(false);
    expect(activity.derived_visits).toBeUndefined();
  });

  it("lists only the market entries as visits", () => {
    const [activity] = withDerivedStoreVisits(
      [plannedVisit],
      [otherWork, market],
    );
    expect(activity.completed).toBe(true);
    expect(activity.derived_visits).toContain("Viva Fresh");
    expect(activity.derived_visits).not.toContain("Punë tjetër");
  });
});
