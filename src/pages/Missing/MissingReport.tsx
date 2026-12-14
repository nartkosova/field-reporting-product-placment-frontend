import { createColumnHelper } from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useState } from "react";
import Select from "react-select";
import { BaseTable } from "../../components/BaseTable/BaseTable";
import ActionButton from "../../components/Buttons/ActionButtons";
import { toast } from "../../components/Toast/toast";
import missingService from "../../services/missingService";
import productServices from "../../services/productServices";
import storeServices from "../../services/storeServices";
import darkSelectStyles from "../../utils/darkSelectStyles";
import { MissingReportResponse, MissingReportRow, MissingThresholds } from "../../types/missingInterface";
import MissingThresholdsPanel from "./MissingThresholdsPanel";

type Option = { value: string; label: string };

const columnHelper = createColumnHelper<MissingReportRow>();

const formatDateTime = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso))
    : "-";

const thresholdSource = (row: MissingReportRow, thresholds?: MissingThresholds) => {
  if (!thresholds) return "";
  if (thresholds.products[String(row.product_id)] !== undefined) return "produkt";
  if (thresholds.categories[row.category] !== undefined) return "kategori";
  return "parazgjedhur";
};

const exportCsv = (rows: MissingReportRow[]) => {
  const header = [
    "Marketi", "Shifra e bleresit", "Produkti", "Kodi Podravka", "Kategoria", "Klasa",
    "Herë rresht", "Pragu", "E ulët që nga", "Kontrolli i fundit", "Kontrolluar nga",
  ];
  const escape = (value: string | number | null) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const body = rows.map((row) => [
    row.store_name, row.store_code, row.product_name, row.podravka_code, row.category,
    row.product_category, row.streak, row.threshold, formatDateTime(row.first_low_at),
    formatDateTime(row.last_checked_at), row.last_user,
  ]);
  const csv = [header, ...body].map((line) => line.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "raporti-i-mungesave.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const MissingReport = () => {
  const [storeOptions, setStoreOptions] = useState<Option[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<Option[]>([]);
  const [productOptions, setProductOptions] = useState<Option[]>([]);
  const [stores, setStores] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [includeBelow, setIncludeBelow] = useState(false);
  const [report, setReport] = useState<MissingReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    storeServices
      .getAllStores()
      .then((list: Array<{ store_id: number; store_name: string; store_code?: string }>) =>
        setStoreOptions(list.map((s) => ({ value: String(s.store_id), label: s.store_name })))
      )
      .catch(() => undefined);
    productServices
      .getProductCategories()
      .then((list: Array<{ category?: string } | string>) => {
        const names = Array.from(
          new Set(list.map((item) => (typeof item === "string" ? item : item?.category ?? "")).filter(Boolean))
        );
        setCategoryOptions(names.map((name) => ({ value: name, label: name })));
      })
      .catch(() => undefined);
    productServices
      .getProducts()
      .then((list: Array<{ product_id: number; name: string; category: string }>) =>
        setProductOptions(
          list.map((p) => ({ value: String(p.product_id), label: `${p.name} · ${p.category}` }))
        )
      )
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(
        await missingService.getReport({
          store_id: stores.map((s) => s.value),
          category: categories.map((c) => c.value),
          include_below: includeBelow,
        })
      );
    } catch (err) {
      console.error("Error loading missing report:", err);
      toast.error("Raporti nuk u ngarkua.");
    } finally {
      setLoading(false);
    }
  }, [stores, categories, includeBelow]);

  useEffect(() => {
    load();
  }, [load]);

  const thresholds = report?.thresholds;

  const columns = useMemo(
    () => [
      columnHelper.accessor("store_name", {
        header: "Marketi",
        size: 200,
        cell: (info) => (
          <span className="block truncate" title={info.getValue()}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("store_code", {
        header: "Shifra e bleresit",
        size: 130,
        cell: (info) => <span className="tabular-nums">{info.getValue() || "-"}</span>,
      }),
      columnHelper.accessor("product_name", {
        header: "Produkti",
        size: 240,
        cell: (info) => (
          <span className="block truncate" title={info.getValue()}>
            {info.getValue()}
            <span className="block text-xs text-neutral-500">{info.row.original.podravka_code}</span>
          </span>
        ),
      }),
      columnHelper.accessor("category", {
        header: "Kategoria",
        size: 140,
        cell: (info) => (
          <span className="block truncate" title={info.getValue()}>
            {info.getValue()}
            <span className="text-xs text-neutral-500"> · {info.row.original.product_category}</span>
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.streak / row.threshold, {
        id: "streak",
        header: "Herë rresht",
        size: 150,
        cell: ({ row }) => {
          const { streak, threshold } = row.original;
          const reached = streak >= threshold;
          return (
            <div>
              <span className={`font-semibold tabular-nums ${reached ? "text-red-300" : "text-amber-300"}`}>
                {streak} / {threshold}
              </span>
              <div className="mt-1 h-1.5 w-full rounded-full bg-neutral-800">
                <div
                  className={`h-1.5 rounded-full ${reached ? "bg-red-500" : "bg-amber-500"}`}
                  style={{ width: `${Math.min(100, (streak / threshold) * 100)}%` }}
                />
              </div>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "threshold_source",
        header: "Pragu nga",
        size: 110,
        cell: ({ row }) => (
          <span className="text-xs text-neutral-400">{thresholdSource(row.original, thresholds)}</span>
        ),
      }),
      columnHelper.accessor("first_low_at", {
        header: "E ulët që nga",
        size: 150,
        cell: (info) => formatDateTime(info.getValue()),
      }),
      columnHelper.accessor("last_checked_at", {
        header: "Kontrolli i fundit",
        size: 150,
        cell: (info) => formatDateTime(info.getValue()),
      }),
      columnHelper.accessor("last_user", {
        header: "Kontrolluar nga",
        size: 140,
        cell: (info) => (
          <span className="block truncate" title={info.getValue()}>
            {info.getValue()}
          </span>
        ),
      }),
    ],
    [thresholds]
  );

  const summary = report?.summary;

  return (
    <div className="py-4 space-y-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-950/80 p-5 shadow-lg">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Raporti i Mungesave</h2>
            <p className="mt-1 text-sm text-neutral-400">
              Produktet që janë shënuar me sasi të ulët disa herë rresht në të njëjtin market.
              Pragu i parazgjedhur: {thresholds?.default ?? 2} herë.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => setShowSettings((v) => !v)} variant="secondary" scrollToTop={false}>
              {showSettings ? "Mbyll pragjet" : "Cilësimet e pragut"}
            </ActionButton>
            <ActionButton
              onClick={() => report && exportCsv(report.data)}
              disabled={!report?.data.length}
              variant="primary"
              scrollToTop={false}
            >
              Eksporto CSV
            </ActionButton>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Select
            isMulti
            options={storeOptions}
            value={stores}
            onChange={(value) => setStores([...value])}
            placeholder="Marketet"
            styles={darkSelectStyles}
            className="min-w-[220px] flex-1"
          />
          <Select
            isMulti
            options={categoryOptions}
            value={categories}
            onChange={(value) => setCategories([...value])}
            placeholder="Kategoritë"
            styles={darkSelectStyles}
            className="min-w-[220px] flex-1"
          />
          <label className="flex items-center gap-2 text-sm text-neutral-300">
            <input
              type="checkbox"
              checked={includeBelow}
              onChange={(event) => setIncludeBelow(event.target.checked)}
            />
            Shfaq edhe ato nën prag (në vëzhgim)
          </label>
        </div>
      </div>

      {showSettings && thresholds && (
        <MissingThresholdsPanel
          thresholds={thresholds}
          categoryOptions={categoryOptions}
          productOptions={productOptions}
          onSaved={load}
        />
      )}

      {summary && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-red-900 bg-red-950/30 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-red-300/80">Mungesa aktive</p>
            <p className="mt-1 text-2xl font-semibold text-white">{summary.flagged}</p>
          </div>
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/70 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-neutral-500">Markete të prekura</p>
            <p className="mt-1 text-2xl font-semibold text-white">{summary.stores}</p>
          </div>
          <div className="rounded-xl border border-amber-900 bg-amber-950/20 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-amber-300/80">Në vëzhgim</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {includeBelow ? summary.watching : "–"}
            </p>
          </div>
        </div>
      )}

      {loading && !report ? (
        <p className="text-neutral-400">Duke ngarkuar...</p>
      ) : report && !report.data.length ? (
        <p className="rounded-xl border border-neutral-800 bg-neutral-950/70 p-6 text-center text-neutral-400">
          Nuk ka mungesa me këto filtra.
        </p>
      ) : (
        report && <BaseTable data={report.data} columns={columns} cellPaddingClassName="px-3 py-2" />
      )}
    </div>
  );
};

export default MissingReport;
