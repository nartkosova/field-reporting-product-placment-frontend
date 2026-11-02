export interface Store {
  store_id: number;
  store_name: string;
  store_code: number;
  store_category: string;
  location: string;
  assigned_users?: string | null;
}
export interface StoreListProps {
  stores: Store[];
  user: string | null;
  showLocation?: boolean;
}

export interface StoreInput
  extends Omit<Store, "store_id" | "assigned_users"> {
  store_channel: string;
  user_ids?: number[];
  sales_rep: string;
}
