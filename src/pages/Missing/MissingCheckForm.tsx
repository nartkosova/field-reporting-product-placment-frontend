import { isAxiosError } from "axios";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import missingService from "../../services/missingService";
import { useSelectedStore } from "../../hooks/useSelectStore";
import { useActiveWorkDay } from "../../hooks/useActiveWorkDay";
import { queueMissingCheck } from "../../db/db";
import { isOnline } from "../../utils/cacheManager";
import { toast } from "../../components/Toast/toast";
import { MissingCheckPayload } from "../../types/missingInterface";
import MissingChecklist, { ChecklistProduct } from "./MissingChecklist";
import { useCategoryProducts } from "./useCategoryProducts";

const newBatchId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

// Every product shown is submitted: ticked = low stock, unticked = fine.
// An unticked product resets that product's "low in a row" count.
const MissingCheckForm = () => {
  const store = useSelectedStore();
  const storeId = Number(store?.store_id) || 0;
  const [searchParams] = useSearchParams();
  const category = searchParams.get("category") || "";
  const navigate = useNavigate();
  const activeWorkDay = useActiveWorkDay();

  const { listed, others, loading, error } = useCategoryProducts(storeId, category);
  const [added, setAdded] = useState<ChecklistProduct[]>([]);
  const [streaks, setStreaks] = useState<Map<number, number>>(new Map());
  const [low, setLow] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const products = useMemo(() => [...listed, ...added], [listed, added]);

  useEffect(() => {
    if (!storeId || !category) return;
    // Last-time hints are a nice-to-have; skip them offline.
    missingService
      .getStoreStatus(storeId, category)
      .then((rows) => setStreaks(new Map(rows.map((row) => [row.product_id, row.streak]))))
      .catch(() => undefined);
  }, [storeId, category]);

  const toggle = (productId: number) =>
    setLow((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });

  const remove = (productId: number) => {
    setAdded((prev) => prev.filter((p) => p.product_id !== productId));
    setLow((prev) => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!products.length || submitting) return;
    setSubmitting(true);
    const payload: MissingCheckPayload = {
      batch_id: newBatchId(),
      store_id: storeId,
      category,
      checked_at: new Date().toISOString(),
      work_log_day_id: activeWorkDay?.work_log_day_id || undefined,
      work_date: activeWorkDay?.work_date || undefined,
      items: products.map((p) => ({ product_id: p.product_id, is_low: low.has(p.product_id) })),
    };
    try {
      if (!isOnline()) {
        await queueMissingCheck(payload);
        toast.info("Offline – raporti u ruajt dhe do të dërgohet më vonë.");
      } else {
        await missingService.createCheck(payload);
        toast.success("Raporti i mungesave u dërgua!");
      }
      navigate(-1);
    } catch (err) {
      console.error("Error submitting missing check:", err);
      if (isAxiosError(err) && err.response) {
        toast.error(
          (err.response.data as { error?: string })?.error || "Gabim gjatë dërgimit të raportit."
        );
        return;
      }
      // Network failure mid-request: keep it so nothing is lost. The server
      // ignores a batch_id it already has, so a later resend is safe.
      try {
        await queueMissingCheck(payload);
        toast.info("Dërgimi dështoi – raporti u ruajt për t'u dërguar më vonë.");
        navigate(-1);
      } catch {
        toast.error("Gabim gjatë dërgimit të raportit.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!storeId || !category) {
    return <p className="p-6 text-center text-neutral-400">Zgjidh marketin dhe kategorinë.</p>;
  }

  return (
    <div className="w-full flex flex-col items-center bg-black">
      <div className="w-full max-w-2xl py-8 px-4 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Mungesat – {category}</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Shëno produktet me sasi të ulët. Produktet e pa shënuara llogariten si në rregull.
          </p>
        </div>

        {loading ? (
          <p className="text-neutral-400">Duke ngarkuar...</p>
        ) : error ? (
          <p className="text-red-300">{error}</p>
        ) : (
          <>
            {!products.length && (
              <p className="text-neutral-400">
                Nuk ka produkte të listuara për këtë kategori. Shto produkte nga lista më poshtë.
              </p>
            )}
            <MissingChecklist
              products={products}
              low={low}
              onToggle={toggle}
              streaks={streaks}
              addOptions={others}
              onAdd={(product) => setAdded((prev) => [...prev, product])}
              onRemove={remove}
            />
          </>
        )}

        <div className="sticky bottom-0 bg-black py-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || loading || !products.length}
            className="w-full rounded-xl bg-white py-3 font-semibold text-black disabled:opacity-50"
          >
            {submitting ? "Duke dërguar..." : `Dërgo (${low.size} me sasi të ulët)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MissingCheckForm;
