import { useCallback } from "react";
import { AssignmentPicker } from "../../../components/AssignmentPicker/AssignmentPicker";
import { AssignmentItem } from "../../../components/AssignmentPicker/assignmentState";
import storeServices from "../../../services/storeServices";
import { Store } from "../../../types/storeInterface";

const toItem = (store: Store): AssignmentItem => ({
  id: store.store_id,
  label: store.store_name,
  detail: `${store.store_code} · ${store.store_category}`,
});

const loadStoreOptions = async (): Promise<AssignmentItem[]> => {
  const stores: Store[] = await storeServices.getAllStores();
  return stores.map(toItem);
};

const UserStoresSection = ({
  userId,
  role,
}: {
  userId: number;
  role: string;
}) => {
  const loadAssigned = useCallback(async () => {
    const stores: Store[] = await storeServices.getAssignedStores(userId);
    return stores.map(toItem);
  }, [userId]);

  const add = useCallback(
    (storeId: number) => storeServices.assignUser(storeId, userId),
    [userId],
  );
  const remove = useCallback(
    (storeId: number) => storeServices.unassignUser(storeId, userId),
    [userId],
  );

  const notice =
    role === "admin"
      ? "Administratorët kanë qasje në të gjitha marketet. Caktimet këtu përdoren vetëm për raporte."
      : role === "viewer"
        ? "Përdoruesve “View Only” nuk mund t’u caktohen markete të reja."
        : undefined;

  return (
    <AssignmentPicker
      title="Marketet"
      searchLabel="Shto ose largo markete"
      emptyText="Asnjë market i caktuar."
      notice={notice}
      canAdd={role !== "viewer"}
      loadAssigned={loadAssigned}
      loadOptions={loadStoreOptions}
      onAdd={add}
      onRemove={remove}
    />
  );
};

export default UserStoresSection;
