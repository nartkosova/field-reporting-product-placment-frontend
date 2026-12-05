import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import missingService from "../../services/missingService";
import { toast } from "../../components/Toast/toast";
import { MissingCheckDetail } from "../../types/missingInterface";
import MissingChecklist, { ChecklistProduct } from "./MissingChecklist";
import { useCategoryProducts } from "./useCategoryProducts";

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

// Edit a sent check. It keeps its original time, so editing changes which
// products were low on that visit without moving it in the streak order.
const UpdateMissingCheck = () => {
  const { checkId } = useParams<{ checkId: string }>();
  const navigate = useNavigate();
  const [check, setCheck] = useState<MissingCheckDetail | null>(null);
  const [products, setProducts] = useState<ChecklistProduct[]>([]);
  const [low, setLow] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { listed, others } = useCategoryProducts(check?.store_id ?? 0, check?.category ?? "");

  useEffect(() => {
    missingService
      .getCheck(Number(checkId))
      .then((detail) => {
        setCheck(detail);
        setProducts(
          detail.items.map((item) => ({
            product_id: item.product_id,
            name: item.name,
            product_category: item.product_category,
          }))
        );
        setLow(new Set(detail.items.filter((item) => item.is_low).map((item) => item.product_id)));
      })
      .catch((err) => {
        setLoadError(
          (isAxiosError(err) && (err.response?.data as { error?: string })?.error) ||
            "Raporti nuk u ngarkua."
        );
      });
  }, [checkId]);

  // Products not in the original check can be added, and those added (or
  // not listed for the store) can be removed again.
  const listedIds = new Set(listed.map((p) => p.product_id));
  const shown = products.map((p) => ({ ...p, removable: !listedIds.has(p.product_id) }));
  const addOptions = [...listed, ...others];

  const toggle = (productId: number) =>
    setLow((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });

  const save = async () => {
    if (!check || !products.length) return;
    setSaving(true);
    try {
      await missingService.updateCheck(
        check.check_id,
        products.map((p) => ({ product_id: p.product_id, is_low: low.has(p.product_id) }))
      );
      toast.success("Raporti u përditësua.");
      navigate(-1);
    } catch (err) {
      toast.error(
        (isAxiosError(err) && (err.response?.data as { error?: string })?.error) ||
          "Raporti nuk u ruajt."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <p className="p-6 text-center text-red-300">{loadError}</p>;
  if (!check) return <p className="p-6 text-center text-neutral-400">Duke ngarkuar...</p>;

  return (
    <div className="w-full flex flex-col items-center bg-black">
      <div className="w-full max-w-2xl py-8 px-4 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Edito Mungesat – {check.category}</h2>
          <p className="mt-1 text-sm text-neutral-400">
            {check.store_name} · {formatDateTime(check.checked_at)}
          </p>
        </div>

        <MissingChecklist
          products={shown}
          low={low}
          onToggle={toggle}
          addOptions={addOptions}
          onAdd={(product) => setProducts((prev) => [...prev, product])}
          onRemove={(productId) => {
            setProducts((prev) => prev.filter((p) => p.product_id !== productId));
            setLow((prev) => {
              const next = new Set(prev);
              next.delete(productId);
              return next;
            });
          }}
        />

        <div className="sticky bottom-0 bg-black py-3">
          <button
            type="button"
            onClick={save}
            disabled={saving || !products.length}
            className="w-full rounded-xl bg-white py-3 font-semibold text-black disabled:opacity-50"
          >
            {saving ? "Duke ruajtur..." : `Ruaj (${low.size} me sasi të ulët)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpdateMissingCheck;
