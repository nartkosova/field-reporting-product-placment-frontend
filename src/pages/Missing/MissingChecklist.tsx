import { useMemo, useState } from "react";
import Select from "react-select";
import darkSelectStyles from "../../utils/darkSelectStyles";

export interface ChecklistProduct {
  product_id: number;
  name: string;
  product_category: string;
  // Products added by hand (not listed for the store) can be taken off again.
  removable?: boolean;
}

// Tap a product to mark it low. Shared by the new-check and edit pages.
const MissingChecklist = ({
  products,
  low,
  onToggle,
  streaks,
  addOptions,
  onAdd,
  onRemove,
}: {
  products: ChecklistProduct[];
  low: Set<number>;
  onToggle: (productId: number) => void;
  streaks?: Map<number, number>;
  addOptions: ChecklistProduct[];
  onAdd: (product: ChecklistProduct) => void;
  onRemove: (productId: number) => void;
}) => {
  const [search, setSearch] = useState("");

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? products.filter((p) => p.name.toLowerCase().includes(term)) : products;
  }, [products, search]);

  const selectOptions = useMemo(() => {
    const shown = new Set(products.map((p) => p.product_id));
    return addOptions
      .filter((p) => !shown.has(p.product_id))
      .map((p) => ({ value: p.product_id, label: `${p.name} - ${p.product_category}`, product: p }));
  }, [addOptions, products]);

  return (
    <div className="space-y-3">
      <Select
        options={selectOptions}
        value={null}
        onChange={(option) => option && onAdd({ ...option.product, removable: true })}
        styles={darkSelectStyles}
        placeholder={
          selectOptions.length ? "Shto produkt që nuk është në listë" : "Nuk ka produkte të tjera për të shtuar"
        }
        isDisabled={!selectOptions.length}
        noOptionsMessage={() => "Asnjë produkt"}
      />

      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Kërko në listë"
        className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neutral-600"
      />

      <ul className="space-y-2">
        {visible.map((product) => {
          const isLow = low.has(product.product_id);
          const streak = streaks?.get(product.product_id) ?? 0;
          return (
            <li key={product.product_id} className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => onToggle(product.product_id)}
                aria-pressed={isLow}
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                  isLow
                    ? "border-red-600 bg-red-950/50"
                    : "border-neutral-800 bg-neutral-900 hover:bg-neutral-800"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-sm ${
                    isLow ? "border-red-400 bg-red-500 text-white" : "border-neutral-600"
                  }`}
                >
                  {isLow ? "✓" : ""}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-white">{product.name}</span>
                  <span className="text-xs text-neutral-400">
                    {product.product_category}
                    {product.removable && " · shtuar"}
                  </span>
                </span>
                {streak > 0 && (
                  <span className="shrink-0 rounded-full border border-amber-700 bg-amber-950/60 px-2 py-0.5 text-xs text-amber-300">
                    E ulët {streak}× rresht
                  </span>
                )}
              </button>
              {product.removable && (
                <button
                  type="button"
                  onClick={() => onRemove(product.product_id)}
                  aria-label={`Hiq ${product.name}`}
                  className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-neutral-400 hover:text-red-300"
                >
                  ✕
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default MissingChecklist;
