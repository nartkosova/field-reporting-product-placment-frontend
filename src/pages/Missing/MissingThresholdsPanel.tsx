import { useState } from "react";
import Select from "react-select";
import { isAxiosError } from "axios";
import missingService from "../../services/missingService";
import { toast } from "../../components/Toast/toast";
import darkSelectStyles from "../../utils/darkSelectStyles";
import { MissingThresholds } from "../../types/missingInterface";

type Option = { value: string; label: string };
type Scope = "default" | "category" | "product";

const inputClass =
  "w-20 rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-white focus:outline-none focus:ring-2 focus:ring-neutral-600";

// Product override wins over category override, which wins over the default.
const MissingThresholdsPanel = ({
  thresholds,
  categoryOptions,
  productOptions,
  onSaved,
}: {
  thresholds: MissingThresholds;
  categoryOptions: Option[];
  productOptions: Option[];
  onSaved: () => void;
}) => {
  const [defaultValue, setDefaultValue] = useState(String(thresholds.default));
  const [newCategory, setNewCategory] = useState<Option | null>(null);
  const [newCategoryValue, setNewCategoryValue] = useState("3");
  const [newProduct, setNewProduct] = useState<Option | null>(null);
  const [newProductValue, setNewProductValue] = useState("3");
  const [saving, setSaving] = useState(false);

  const productLabel = (id: string) =>
    productOptions.find((option) => option.value === id)?.label ?? `Produkti #${id}`;

  const save = async (scope: Scope, key: string | null, value: string | null) => {
    const threshold = value === null ? null : Number(value);
    if (threshold !== null && (!Number.isInteger(threshold) || threshold < 1)) {
      toast.error("Pragu duhet të jetë numër i plotë, të paktën 1.");
      return false;
    }
    setSaving(true);
    try {
      await missingService.setThreshold(scope, key, threshold);
      toast.success(value === null ? "Pragu u hoq." : "Pragu u ruajt.");
      onSaved();
      return true;
    } catch (err) {
      toast.error(
        (isAxiosError(err) && (err.response?.data as { error?: string })?.error) ||
          "Pragu nuk u ruajt."
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const categoryEntries = Object.entries(thresholds.categories).sort(([a], [b]) => a.localeCompare(b));
  const productEntries = Object.entries(thresholds.products).sort(([a], [b]) =>
    productLabel(a).localeCompare(productLabel(b))
  );

  const row = "flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-2";
  const removeButton = "ml-auto text-xs text-red-300 hover:underline disabled:opacity-50";
  const addButton =
    "rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50";

  return (
    <div className="grid gap-4 rounded-2xl border border-neutral-800 bg-neutral-950/80 p-5 lg:grid-cols-3">
      <section className="space-y-2">
        <h3 className="font-semibold text-white">Pragu i parazgjedhur</h3>
        <p className="text-xs text-neutral-400">
          Sa herë rresht duhet të jetë e ulët një produkt para se të shfaqet në raport.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            value={defaultValue}
            onChange={(event) => setDefaultValue(event.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            className={addButton}
            disabled={saving || defaultValue === String(thresholds.default)}
            onClick={() => save("default", null, defaultValue)}
          >
            Ruaj
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-white">Sipas kategorisë</h3>
        <div className="space-y-1">
          {categoryEntries.length === 0 && (
            <p className="text-xs text-neutral-500">Asnjë – përdoret pragu i parazgjedhur.</p>
          )}
          {categoryEntries.map(([category, value]) => (
            <div key={category} className={row}>
              <span className="truncate text-sm text-neutral-200" title={category}>
                {category}
              </span>
              <span className="text-sm font-semibold text-white">{value}×</span>
              <button
                type="button"
                className={removeButton}
                disabled={saving}
                onClick={() => save("category", category, null)}
              >
                Hiq
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            options={categoryOptions}
            value={newCategory}
            onChange={setNewCategory}
            placeholder="Kategoria"
            styles={darkSelectStyles}
            className="min-w-[160px] flex-1"
          />
          <input
            type="number"
            min={1}
            value={newCategoryValue}
            onChange={(event) => setNewCategoryValue(event.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            className={addButton}
            disabled={saving || !newCategory}
            onClick={async () => {
              if (newCategory && (await save("category", newCategory.value, newCategoryValue))) {
                setNewCategory(null);
              }
            }}
          >
            Shto
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-white">Sipas produktit</h3>
        <div className="space-y-1">
          {productEntries.length === 0 && (
            <p className="text-xs text-neutral-500">Asnjë – përdoret pragu i kategorisë.</p>
          )}
          {productEntries.map(([productId, value]) => (
            <div key={productId} className={row}>
              <span className="truncate text-sm text-neutral-200" title={productLabel(productId)}>
                {productLabel(productId)}
              </span>
              <span className="text-sm font-semibold text-white">{value}×</span>
              <button
                type="button"
                className={removeButton}
                disabled={saving}
                onClick={() => save("product", productId, null)}
              >
                Hiq
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            options={productOptions}
            value={newProduct}
            onChange={setNewProduct}
            placeholder="Produkti"
            styles={darkSelectStyles}
            className="min-w-[160px] flex-1"
          />
          <input
            type="number"
            min={1}
            value={newProductValue}
            onChange={(event) => setNewProductValue(event.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            className={addButton}
            disabled={saving || !newProduct}
            onClick={async () => {
              if (newProduct && (await save("product", newProduct.value, newProductValue))) {
                setNewProduct(null);
              }
            }}
          >
            Shto
          </button>
        </div>
      </section>
    </div>
  );
};

export default MissingThresholdsPanel;
