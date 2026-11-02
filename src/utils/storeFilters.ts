// Narrows the report store filter to the selected users. An admin can work in
// every market, so selecting one keeps the whole list.
export const filterStoresByUsers = <T extends { user_ids: number[] }>(
  stores: T[],
  selectedUsers: string[],
  users: Array<{ user_id: string | number; role?: string }>,
): T[] => {
  if (!selectedUsers.length) return stores;

  const selectedAdmin = users.some(
    (user) =>
      user.role === "admin" && selectedUsers.includes(String(user.user_id)),
  );
  if (selectedAdmin) return stores;

  return stores.filter((store) =>
    store.user_ids.some((id) => selectedUsers.includes(String(id))),
  );
};
