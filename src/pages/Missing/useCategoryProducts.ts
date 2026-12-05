import { useEffect, useState } from "react";
import productServices from "../../services/productServices";
import storeServices from "../../services/storeServices";
import { ChecklistProduct } from "./MissingChecklist";

type RawProduct = { product_id?: number; name: string; category: string; product_category: string };

// The other-products endpoint answers 204 (empty body) for class-A stores,
// so anything that isn't an array means "no products".
const toChecklist = (list: unknown, category: string): ChecklistProduct[] =>
  (Array.isArray(list) ? (list as RawProduct[]) : [])
    .filter((p) => p.product_id && p.category === category)
    .map((p) => ({ product_id: p.product_id!, name: p.name, product_category: p.product_category }))
    .sort((a, b) => a.product_category.localeCompare(b.product_category) || a.name.localeCompare(b.name));

// The store's own products in a category, plus products of that category
// listed in other stores (offered under "Shto produkt"). Both lists are cached
// for offline use by the services, same as the PPL form.
export const useCategoryProducts = (storeId: number, category: string) => {
  const [listed, setListed] = useState<ChecklistProduct[]>([]);
  const [others, setOthers] = useState<ChecklistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId || !category) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.allSettled([
      productServices.getProductsByStoreId(storeId),
      storeServices.getOtherStoreProducts(storeId),
    ]).then(([own, other]) => {
      if (cancelled) return;
      if (own.status === "fulfilled") setListed(toChecklist(own.value, category));
      else setError("Produktet nuk u ngarkuan.");
      if (other.status === "fulfilled") setOthers(toChecklist(other.value, category));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [storeId, category]);

  return { listed, others, loading, error };
};
