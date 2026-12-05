import { Store } from "../../types/storeInterface";

export const userNavItems = (storeInfo: Store | null) => [
  {
    to: `/ppl-store/${storeInfo?.store_id || ""}`,
    label: "PPL",
    disabled: !storeInfo,
    requiresStoreVisit: true,
    ariaLabel: "PPL Store",
  },
  {
    to: `/mungesat/${storeInfo?.store_id || ""}`,
    label: "Mungesat",
    disabled: !storeInfo,
    requiresStoreVisit: true,
  },
  { to: "/edit-ppl", label: "Edito PPL" },
  {
    to: `/photos/${storeInfo?.store_id || ""}`,
    label: "Krijo Foto",
    disabled: !storeInfo,
    requiresStoreVisit: true,
  },
  { to: "/proex-vfs", label: "Proex/VFS" },
  { to: "/photos/edit", label: "Edito Fotot" },
  { to: "/reports", label: "Raporte" },
];

export const adminNavItems = [
  { to: "/reports", label: "Raporte" },
  { to: "/settings", label: "Krijo/Edito" },
];
