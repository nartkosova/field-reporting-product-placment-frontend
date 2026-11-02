import { describe, expect, it } from "vitest";
import { filterStoresByUsers } from "./storeFilters";

const stores = [
  { store_id: 1, user_ids: [10, 11] },
  { store_id: 2, user_ids: [11] },
  { store_id: 3, user_ids: [] },
];
const users = [
  { user_id: 10, role: "employee" },
  { user_id: 11, role: "employee" },
  { user_id: 12, role: "admin" },
];

const ids = (selected: string[]) =>
  filterStoresByUsers(stores, selected, users).map((store) => store.store_id);

describe("filterStoresByUsers", () => {
  it("keeps everything when nobody is selected", () => {
    expect(ids([])).toEqual([1, 2, 3]);
  });

  it("matches a store through any of its users", () => {
    expect(ids(["10"])).toEqual([1]);
    expect(ids(["11"])).toEqual([1, 2]);
  });

  it("keeps every store when the selection includes an admin", () => {
    expect(ids(["10", "12"])).toEqual([1, 2, 3]);
  });
});
