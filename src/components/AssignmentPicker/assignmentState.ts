export interface AssignmentItem {
  id: number;
  label: string;
  detail?: string;
}

export type AssignmentOperation = "add" | "remove";

export interface AssignmentState {
  assigned: AssignmentItem[];
  pending: Record<number, AssignmentOperation>;
}

export type AssignmentAction =
  | { type: "loaded"; items: AssignmentItem[] }
  | { type: "start"; operation: AssignmentOperation; item: AssignmentItem }
  | { type: "succeed"; id: number }
  | { type: "fail"; operation: AssignmentOperation; item: AssignmentItem };

export const initialAssignmentState: AssignmentState = {
  assigned: [],
  pending: {},
};

const sortItems = (items: AssignmentItem[]) =>
  [...items].sort((a, b) => a.label.localeCompare(b.label));

const withItem = (items: AssignmentItem[], item: AssignmentItem) =>
  sortItems([...items.filter((existing) => existing.id !== item.id), item]);

const withoutItem = (items: AssignmentItem[], id: number) =>
  items.filter((item) => item.id !== id);

const withoutPending = (pending: AssignmentState["pending"], id: number) => {
  const next = { ...pending };
  delete next[id];
  return next;
};

// Changes show immediately and each one saves on its own, so a failure rolls
// back that single item and leaves changes to other items alone.
export const assignmentReducer = (
  state: AssignmentState,
  action: AssignmentAction,
): AssignmentState => {
  switch (action.type) {
    case "loaded":
      return { assigned: sortItems(action.items), pending: {} };
    case "start":
      return {
        assigned:
          action.operation === "add"
            ? withItem(state.assigned, action.item)
            : withoutItem(state.assigned, action.item.id),
        pending: { ...state.pending, [action.item.id]: action.operation },
      };
    case "succeed":
      return { ...state, pending: withoutPending(state.pending, action.id) };
    case "fail":
      return {
        assigned:
          action.operation === "add"
            ? withoutItem(state.assigned, action.item.id)
            : withItem(state.assigned, action.item),
        pending: withoutPending(state.pending, action.item.id),
      };
  }
};

// So "prishtine" finds "Prishtinë" and "c" finds "ç".
const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export const filterAssignmentItems = (
  items: AssignmentItem[],
  query: string,
) => {
  const needle = normalizeSearch(query.trim());
  if (!needle) return items;

  return items.filter((item) =>
    normalizeSearch(`${item.label} ${item.detail ?? ""}`).includes(needle),
  );
};
