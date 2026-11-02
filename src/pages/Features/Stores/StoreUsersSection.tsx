import { useCallback } from "react";
import { AssignmentPicker } from "../../../components/AssignmentPicker/AssignmentPicker";
import { AssignmentItem } from "../../../components/AssignmentPicker/assignmentState";
import storeServices from "../../../services/storeServices";
import userService from "../../../services/userService";
import { UserInput } from "../../../types/userInterface";

const toItem = (user: Pick<UserInput, "user_id" | "user" | "role">) => ({
  id: user.user_id,
  label: user.user,
  detail: user.role,
});

const loadUserOptions = async (): Promise<AssignmentItem[]> => {
  const users: UserInput[] = await userService.getAllUsers();
  return users.map(toItem);
};

const StoreUsersSection = ({ storeId }: { storeId: number }) => {
  const loadAssigned = useCallback(async () => {
    const users: UserInput[] = await storeServices.getStoreUsers(storeId);
    return users.map(toItem);
  }, [storeId]);

  const add = useCallback(
    (userId: number) => storeServices.assignUser(storeId, userId),
    [storeId],
  );
  const remove = useCallback(
    (userId: number) => storeServices.unassignUser(storeId, userId),
    [storeId],
  );

  return (
    <AssignmentPicker
      title="Përdoruesit"
      searchLabel="Shto ose largo përdorues"
      emptyText="Asnjë përdorues i caktuar."
      loadAssigned={loadAssigned}
      loadOptions={loadUserOptions}
      onAdd={add}
      onRemove={remove}
    />
  );
};

export default StoreUsersSection;
