export const storeFields = [
  {
    name: "store_name",
    label: "Emri i dyqanit",
  },
  {
    name: "store_code",
    label: "Kodi i dyqanit",
    type: "number",
  },
  {
    name: "store_channel",
    label: "Kanali i dyqanit",
    type: "select",
    options: [
      { label: "MT", value: "MT" },
      { label: "TT", value: "TT" },
    ],
  },
  {
    name: "store_category",
    label: "Kategoria e dyqanit",
    type: "select",
    options: [
      { label: "A", value: "A" },
      { label: "B", value: "B" },
      { label: "C", value: "C" },
      { label: "D", value: "D" },
      { label: "E", value: "E" },
      { label: "F", value: "F" },
      { label: "G", value: "G" },
    ],
  },
  {
    name: "sales_rep",
    label: "Përfaqësuesi i Shitjes",
  },
  {
    name: "location",
    label: "Lokacioni",
  },
];

export const createStoreFields = ({
  userOptions,
}: {
  userOptions: { label: string; value: number }[];
}) => [
  ...storeFields,
  {
    name: "user_ids",
    label: "Përdoruesit",
    type: "select",
    isMulti: true,
    options: userOptions,
  },
];
