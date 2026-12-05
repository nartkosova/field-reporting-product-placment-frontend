/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import Select from "react-select";
// import storeServices from "../../services/storeServices";
// import { Store } from "../../types/storeInterface";
import productServices from "../../services/productServices";
import { useSelectedStore } from "../../hooks/useSelectStore";
import { NavButton } from "../NavButton/NavButton";

interface CategorySelectorProps {
  routeBase: string;
  buttonLinks: {
    label: string;
    path: string;
  }[];
  categoryRequired?: boolean;
  textRendered?: boolean;
  storeRequired?: boolean;
  multiCategory?: boolean;
}

type CategoryOption = { value: string; label: string };

const SINGLE_CATEGORY_KEY = "selectedCategory";
const MULTI_CATEGORY_KEY = "selectedCategories";

const readStoredCategories = (multiCategory: boolean): string[] => {
  if (!multiCategory) {
    const stored = localStorage.getItem(SINGLE_CATEGORY_KEY);
    return stored ? [stored] : [];
  }
  try {
    const stored = JSON.parse(localStorage.getItem(MULTI_CATEGORY_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((c) => typeof c === "string") : [];
  } catch {
    return [];
  }
};

const persistCategories = (multiCategory: boolean, categories: string[]) => {
  const key = multiCategory ? MULTI_CATEGORY_KEY : SINGLE_CATEGORY_KEY;
  if (!categories.length) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(key, multiCategory ? JSON.stringify(categories) : categories[0]);
};

const toOption = (category: string): CategoryOption => ({
  value: category,
  label: category,
});

const CategorySelector: React.FC<CategorySelectorProps> = ({
  routeBase,
  buttonLinks,
  categoryRequired = true,
  textRendered = true,
  storeRequired = true,
  multiCategory = false,
}) => {
  const selectedStore = useSelectedStore();
  const storeId = selectedStore?.store_id || 0;
  const location = useLocation();
  const company = useParams<{ company: string }>().company;

  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [storeCategories, setStoreCategories] = useState<string[]>([]);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    if (!categoryRequired) return;

    const fetchCategories = async () => {
      try {
        const response = await productServices.getProductCategories();
        const normalizedCategories = Array.isArray(response)
          ? response
              .map((item: { category?: string } | string) =>
                typeof item === "string" ? item : item?.category ?? ""
              )
              .filter((category): category is string => Boolean(category))
          : [];
        const uniqueCategories = Array.from(new Set(normalizedCategories));

        setAllCategories(uniqueCategories);
        localStorage.setItem(
          "allProductCategories",
          JSON.stringify(uniqueCategories)
        );
      } catch (err) {
        console.error("Error fetching product categories:", err);
        const cachedCategories = localStorage.getItem("allProductCategories");
        if (cachedCategories) {
          setAllCategories(JSON.parse(cachedCategories));
        }
      }
    };

    fetchCategories();
  }, [categoryRequired]);

  useEffect(() => {
    if (!categoryRequired || !storeRequired || !storeId) {
      setStoreCategories([]);
      return;
    }

    const fetchStoreCategories = async () => {
      try {
        const products = await productServices.getProductsByStoreId(storeId);
        const uniqueCategories: string[] = Array.from(
          new Set(
            products
              .map((p: { category?: string }) => p.category ?? "")
              .filter((category: string): category is string =>
                Boolean(category)
              )
          )
        );
        setStoreCategories(uniqueCategories);

        const storeCategoriesKey = `store_${storeId}_categories`;
        Object.keys(localStorage).forEach((key) => {
          if (
            key.startsWith("store_") &&
            key.endsWith("_categories") &&
            key !== storeCategoriesKey
          ) {
            localStorage.removeItem(key);
          }
        });

        localStorage.setItem(
          storeCategoriesKey,
          JSON.stringify(uniqueCategories)
        );
      } catch (err) {
        console.error("Error fetching store categories:", err);
        const cachedStoreCategories = localStorage.getItem(
          `store_${storeId}_categories`
        );
        if (cachedStoreCategories) {
          setStoreCategories(JSON.parse(cachedStoreCategories));
        }
      }
    };

    fetchStoreCategories();
  }, [storeId, storeRequired, categoryRequired]);

  useEffect(() => {
    const urlCategories = new URLSearchParams(location.search)
      .getAll("category")
      .filter(Boolean);
    const initial = urlCategories.length
      ? urlCategories
      : readStoredCategories(multiCategory);
    const limited = multiCategory ? initial : initial.slice(0, 1);

    setSelectedCategories(limited);
    persistCategories(multiCategory, limited);
  }, [location.search, multiCategory]);

  useEffect(() => {
    if (!selectedCategories.length) return;

    const known =
      allCategories.length === 0
        ? selectedCategories
        : selectedCategories.filter((c) => allCategories.includes(c));
    if (known.length !== selectedCategories.length) {
      setSelectedCategories(known);
      persistCategories(multiCategory, known);
      return;
    }

    const allInStore =
      storeCategories.length === 0 ||
      selectedCategories.every((c) => storeCategories.includes(c));

    if (!showAllCategories && !allInStore) {
      setShowAllCategories(true);
    }
  }, [
    selectedCategories,
    allCategories,
    storeCategories,
    showAllCategories,
    multiCategory,
  ]);

  const categories = useMemo(() => {
    if (showAllCategories || !storeCategories.length) {
      return allCategories;
    }
    return storeCategories;
  }, [allCategories, storeCategories, showAllCategories]);

  const handleCategoryChange = (
    selected: CategoryOption | readonly CategoryOption[] | null
  ) => {
    const next = Array.isArray(selected)
      ? selected.map((option) => option.value)
      : selected
      ? [(selected as CategoryOption).value]
      : [];
    setSelectedCategories(next);
    persistCategories(multiCategory, next);
  };

  const hasCategory = selectedCategories.length > 0;
  const categoryQuery = new URLSearchParams(
    selectedCategories.map((c) => ["category", c])
  ).toString();

  const handleToggleAllCategories = () => {
    setShowAllCategories((prev) => !prev);
  };

  return (
    <div className="flex flex-col w-full justify-center items-center bg-black shadow-lg space-y-6">
      {textRendered && (
        <p className="text-2xl font-bold text-white text-center mb-6">
          Jeni në shitoren{" "}
          <span className="text-neutral-300">{selectedStore?.store_name}</span>
          {categoryRequired && (
            <span className="text-gray-400">
              , zgjidhni kategorinë dhe opsionin.
            </span>
          )}
        </p>
      )}
      {categoryRequired && (
        <div className="w-full space-y-3">
          {storeRequired &&
            storeCategories.length > 0 &&
            allCategories.length > 0 && (
              <label className="flex items-center space-x-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={showAllCategories}
                  onChange={handleToggleAllCategories}
                  className="w-6 h-6 appearance-none rounded border border-neutral-700 bg-neutral-900 checked:bg-blue-600 checked:border-blue-600 focus:outline-1 cursor-pointer transition-colors"
                />
                <span>Shfaq të gjitha kategoritë</span>
              </label>
            )}
          <Select
            className="w-full"
            options={categories.map(toOption)}
            isMulti={multiCategory}
            closeMenuOnSelect={!multiCategory}
            value={
              multiCategory
                ? selectedCategories.map(toOption)
                : hasCategory
                ? toOption(selectedCategories[0])
                : null
            }
            onChange={handleCategoryChange}
            placeholder={
              multiCategory ? "Zgjidh kategoritë..." : "Zgjidh kategorinë..."
            }
            isClearable
            styles={{
              control: (provided: any) => ({
                ...provided,
                backgroundColor: "#18181b",
                borderColor: "#27272a",
                color: "#fff",
              }),
              menu: (provided: any) => ({
                ...provided,
                backgroundColor: "#18181b",
                color: "#fff",
              }),
              option: (provided: any, state: any) => ({
                ...provided,
                backgroundColor: state.isSelected
                  ? "#27272a"
                  : state.isFocused
                  ? "#27272a"
                  : "#18181b",
                color: "#fff",
              }),
              singleValue: (provided: any) => ({
                ...provided,
                color: "#fff",
              }),
              multiValue: (provided: any) => ({
                ...provided,
                backgroundColor: "#27272a",
                color: "#fff",
              }),
              multiValueLabel: (provided: any) => ({
                ...provided,
                color: "#fff",
              }),
              input: (provided: any) => ({
                ...provided,
                color: "#fff",
              }),
            }}
          />
        </div>
      )}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
        {buttonLinks.map(({ label, path }) => {
          const categoryNotRequired =
            label.toLowerCase() === "fletushka" ||
            label.toLowerCase() === "korporative";
          const storeSegment = storeId ? `/${storeId}` : "";
          const companySegment = company ? `/${company}` : "";

          const fullPath = !storeRequired
            ? `${routeBase}${path}`
            : categoryNotRequired
            ? `${routeBase}${storeSegment}${companySegment}${path}`
            : categoryRequired
            ? `${routeBase}${storeSegment}${companySegment}${path}?${categoryQuery}`
            : `${routeBase}${storeSegment}${companySegment}${path}`;
          const isDisabled = categoryNotRequired
            ? hasCategory
            : categoryRequired && !hasCategory;

          return (
            // <div className="flex flex-col justify-center items-center bg-black shadow-lg space-y-6">
            <NavButton
              key={label}
              to={fullPath}
              disabled={isDisabled}
              variant="card"
            >
              {label}
            </NavButton>
          );
        })}
      </div>
    </div>
  );
};

export default CategorySelector;
