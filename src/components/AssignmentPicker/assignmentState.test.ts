import { describe, expect, it } from "vitest";
import {
  AssignmentAction,
  AssignmentState,
  assignmentReducer,
  filterAssignmentItems,
  initialAssignmentState,
} from "./assignmentState";

const arben = { id: 1, label: "Arben" };
const blerta = { id: 2, label: "Blerta" };
const gent = { id: 3, label: "Gent" };

const run = (actions: AssignmentAction[], state = initialAssignmentState) =>
  actions.reduce<AssignmentState>(assignmentReducer, state);

const loaded = run([{ type: "loaded", items: [gent, arben] }]);
const labels = (state: AssignmentState) =>
  state.assigned.map((item) => item.label);

describe("assignmentReducer", () => {
  it("sorts what it loads and clears pending changes", () => {
    expect(labels(loaded)).toEqual(["Arben", "Gent"]);
    expect(loaded.pending).toEqual({});
  });

  it("adds optimistically, in order, without replacing anyone", () => {
    const state = run(
      [{ type: "start", operation: "add", item: blerta }],
      loaded,
    );
    expect(labels(state)).toEqual(["Arben", "Blerta", "Gent"]);
    expect(state.pending).toEqual({ 2: "add" });
  });

  it("keeps the change once it is saved", () => {
    const state = run(
      [
        { type: "start", operation: "add", item: blerta },
        { type: "succeed", id: 2 },
      ],
      loaded,
    );
    expect(labels(state)).toContain("Blerta");
    expect(state.pending).toEqual({});
  });

  it("rolls a failed add back", () => {
    const state = run(
      [
        { type: "start", operation: "add", item: blerta },
        { type: "fail", operation: "add", item: blerta },
      ],
      loaded,
    );
    expect(labels(state)).toEqual(["Arben", "Gent"]);
    expect(state.pending).toEqual({});
  });

  it("removes one item and leaves the others", () => {
    const state = run(
      [{ type: "start", operation: "remove", item: arben }],
      loaded,
    );
    expect(labels(state)).toEqual(["Gent"]);
  });

  it("restores a failed removal in its place", () => {
    const state = run(
      [
        { type: "start", operation: "remove", item: arben },
        { type: "fail", operation: "remove", item: arben },
      ],
      loaded,
    );
    expect(labels(state)).toEqual(["Arben", "Gent"]);
  });

  it("rolls back only the change that failed", () => {
    const state = run(
      [
        { type: "start", operation: "add", item: blerta },
        { type: "start", operation: "remove", item: gent },
        { type: "fail", operation: "add", item: blerta },
        { type: "succeed", id: 3 },
      ],
      loaded,
    );
    expect(labels(state)).toEqual(["Arben"]);
    expect(state.pending).toEqual({});
  });
});

describe("filterAssignmentItems", () => {
  const items = [
    { id: 1, label: "Viva Fresh Prishtinë", detail: "VFS-001 · A" },
    { id: 2, label: "Interex Gjakovë", detail: "INT-002 · B" },
    { id: 3, label: "Maxi Çagllavicë", detail: "MX-3 · C" },
  ];

  it("returns everything for an empty search", () => {
    expect(filterAssignmentItems(items, "   ")).toEqual(items);
  });

  it("ignores case and Albanian letters", () => {
    expect(filterAssignmentItems(items, "PRISHTINE")).toEqual([items[0]]);
    expect(filterAssignmentItems(items, "caglla")).toEqual([items[2]]);
  });

  it("also searches the details", () => {
    expect(filterAssignmentItems(items, "int-002")).toEqual([items[1]]);
  });
});
