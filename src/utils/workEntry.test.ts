import { describe, expect, it } from "vitest";
import { buildWorkEntryPayload, getEntryTitle } from "./workEntry";

describe("buildWorkEntryPayload", () => {
  it("sends a market entry with its store and without the reason", () => {
    expect(buildWorkEntryPayload("market", 7, "stale reason")).toEqual({
      entry_type: "market",
      store_id: 7,
    });
  });

  it("never sends a store on an entry without a market", () => {
    for (const type of ["other_work", "private_work"] as const) {
      expect(buildWorkEntryPayload(type, 7, "Takim")).toEqual({
        entry_type: type,
        reason: "Takim",
      });
    }
  });

  it("trims the reason and turns a blank one into null", () => {
    expect(buildWorkEntryPayload("other_work", null, "  Takim ").reason).toBe(
      "Takim",
    );
    expect(buildWorkEntryPayload("other_work", null, "   ").reason).toBeNull();
  });
});

describe("getEntryTitle", () => {
  it("uses the store name, or the type label when there is no store", () => {
    expect(
      getEntryTitle({ entry_type: "market", store_name: "Viva Fresh" }),
    ).toBe("Viva Fresh");
    expect(
      getEntryTitle({ entry_type: "private_work", store_name: null }),
    ).toBe("Punë private");
  });
});
