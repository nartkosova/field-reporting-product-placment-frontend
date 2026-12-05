import { ColumnSizingState, createColumnHelper, VisibilityState } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";
import { BaseTable } from "../../components/BaseTable/BaseTable";
import {
  DetailedWorkDayReportRow,
  DetailedWorkDayReportSummary,
} from "../../types/workDayReportInterface";
import {
  WORK_LOG_STATUS_OPTIONS,
  getWorkLogStatusBadge,
  getWorkLogStatusLabel,
} from "../../types/workDayInterface";
import PhotoGallery from "../../components/PhotoGallery/PhotoGallery";
import {
  withDerivedStoreVisits,
  CRITICAL_FLAGS,
  FLAG_LABELS,
  STATUS_STYLES,
  formatMinutes,
  formatTime,
} from "../../utils/attendance";
import { getEntryTitle } from "../../utils/workEntry";
import { EntryTypeBadge } from "../../components/EntryTypeSelector/EntryTypeBadge";
import ClampedCell from "./ClampedCell";
import {
  formatMoney,
  formatNumber,
  formatWorkDate,
  getActivityLabel,
  getPricePerLiter,
  sumBy,
} from "./workDayReportUtils";

const columnHelper = createColumnHelper<DetailedWorkDayReportRow>();

type Density = "compact" | "normal" | "comfortable";

interface ReportPrefs {
  sizing: ColumnSizingState;
  visibility: VisibilityState;
  density: Density;
  clampLines: number;
}

const PREFS_KEY = "workDayReport.prefs.v1";

// Columns hidden until the user turns them on from the "Kolonat" menu.
const DEFAULT_HIDDEN: VisibilityState = {
  start_kilometers: false,
  end_kilometers: false,
  other_travel_cost: false,
  absence_reason: false,
  gallery: false,
};

const DEFAULT_PREFS: ReportPrefs = {
  sizing: {},
  visibility: DEFAULT_HIDDEN,
  density: "normal",
  clampLines: 2,
};

const loadPrefs = (): ReportPrefs => {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ReportPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
};

const DENSITY_PADDING: Record<Density, string> = {
  compact: "px-2 py-1",
  normal: "px-3 py-2",
  comfortable: "px-4 py-3",
};

const DENSITY_LABELS: Record<Density, string> = {
  compact: "Kompakt",
  normal: "Normal",
  comfortable: "I gjerë",
};

const CLAMP_OPTIONS = [
  { value: 1, label: "1 rresht" },
  { value: 2, label: "2 rreshta" },
  { value: 3, label: "3 rreshta" },
  { value: 5, label: "5 rreshta" },
  { value: 0, label: "Gjithë tekstin" },
];

const numericCell = "text-right tabular-nums";

const SummaryTile = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) => (
  <div className="rounded-xl border border-neutral-800 bg-neutral-950/70 px-4 py-3">
    <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
    <p className="mt-1 text-xl font-semibold text-white tabular-nums">{value}</p>
    {hint && <p className="mt-0.5 text-xs text-neutral-400">{hint}</p>}
  </div>
);

const ReportSummary = ({
  summary,
  total,
}: {
  summary?: DetailedWorkDayReportSummary;
  total: number;
}) => {
  if (!summary) return null;

  const workingDays = WORK_LOG_STATUS_OPTIONS.filter((option) => option.working).reduce(
    (count, option) => count + (summary.status_counts[option.value] ?? 0),
    0
  );
  const avgPrice = getPricePerLiter(summary.fuel_cost, summary.fuel_liters);
  const avgKmPerLiter =
    summary.fuel_liters > 0 ? summary.kilometers_driven / summary.fuel_liters : null;
  const fuelPer100Km =
    summary.kilometers_driven > 0 ? (summary.fuel_liters / summary.kilometers_driven) * 100 : null;

  return (
    <div className="mb-4 space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <SummaryTile
          label="Ditë gjithsej"
          value={formatNumber(total)}
          hint={`${summary.user_count} punonjës`}
        />
        <SummaryTile
          label="Ditë pune"
          value={formatNumber(workingDays)}
          hint={`${formatNumber(total - workingDays)} ditë jo-pune`}
        />
        <SummaryTile label="Kilometra" value={formatNumber(summary.kilometers_driven)} />
        <SummaryTile
          label="Karburanti"
          value={`${formatNumber(summary.fuel_liters)} L`}
          hint={
            fuelPer100Km !== null
              ? `${formatNumber(fuelPer100Km)} L/100km · ${formatNumber(avgKmPerLiter)} km/L`
              : `${summary.fuel_entries} hyrje`
          }
        />
        <SummaryTile
          label="Kosto karburanti"
          value={formatMoney(summary.fuel_cost)}
          hint={avgPrice !== null ? `Mesatarisht ${formatMoney(avgPrice)}/L` : undefined}
        />
        <SummaryTile
          label="Kosto totale udhëtimi"
          value={formatMoney(summary.fuel_cost + summary.other_travel_cost)}
          hint={`Tjera: ${formatMoney(summary.other_travel_cost)}`}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {WORK_LOG_STATUS_OPTIONS.filter((option) => summary.status_counts[option.value]).map(
          (option) => (
            <span
              key={option.value}
              className={`rounded-full border px-3 py-1 text-xs ${option.badge}`}
            >
              {option.label}: {summary.status_counts[option.value]}
            </span>
          )
        )}
      </div>
    </div>
  );
};

const WorkDayReportTable = ({
  data,
  summary,
  total,
}: {
  data: DetailedWorkDayReportRow[];
  summary?: DetailedWorkDayReportSummary;
  total: number;
}) => {
  const [prefs, setPrefs] = useState<ReportPrefs>(loadPrefs);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Preferences are a convenience; ignore storage being unavailable.
    }
  }, [prefs]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const lines = prefs.clampLines;

  const columns = useMemo(
    () => [
      columnHelper.accessor("user", {
        header: "Përdoruesi",
        size: 140,
        cell: (info) => (
          <span className="block truncate" title={info.getValue()}>
            {info.getValue()}
          </span>
        ),
        footer: () => <span className="text-neutral-400">Totali (faqja)</span>,
      }),
      columnHelper.accessor("work_date", {
        header: "Data",
        size: 105,
        cell: (info) => <span className="whitespace-nowrap">{formatWorkDate(info.getValue())}</span>,
      }),
      columnHelper.accessor("status", {
        header: "Kategoria",
        size: 140,
        cell: (info) => (
          <span
            className={`inline-block max-w-full truncate rounded-full border px-2 py-0.5 text-xs ${getWorkLogStatusBadge(
              info.getValue()
            )}`}
            title={getWorkLogStatusLabel(info.getValue())}
          >
            {getWorkLogStatusLabel(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "verification",
        header: "Verifikimi",
        size: 190,
        cell: ({ row }) => {
          const v = row.original.verification;
          if (!v) return "-";
          return (
            <div className="space-y-1">
              <span
                className={`inline-block rounded-full border px-2 py-0.5 text-xs ${
                  STATUS_STYLES[v.verification_status].className
                }`}
              >
                {STATUS_STYLES[v.verification_status].label}
              </span>
              {v.flags.length > 0 && (
                <ClampedCell
                  lines={lines}
                  title={v.flags.map((flag) => FLAG_LABELS[flag]).join("; ")}
                >
                  {v.flags.map((flag) => (
                    <span
                      key={flag}
                      className={`mr-1 text-xs ${
                        CRITICAL_FLAGS.includes(flag) ? "text-red-300" : "text-amber-200"
                      }`}
                    >
                      {FLAG_LABELS[flag]};
                    </span>
                  ))}
                </ClampedCell>
              )}
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "gallery",
        header: "Fotot",
        size: 130,
        cell: ({ row }) => (
          <PhotoGallery
            photos={row.original.verification?.gallery || []}
            title={`${row.original.user} · ${formatWorkDate(row.original.work_date)}`}
            editable
          />
        ),
      }),
      columnHelper.display({
        id: "hours",
        header: "Orari",
        size: 160,
        cell: ({ row }) => {
          const v = row.original.verification;
          if (!v || !v.check_in_at) return "-";
          if (!v.check_out_at && v.estimated_check_out_at) {
            return (
              <span>
                {formatTime(v.check_in_at)} –{" "}
                <span
                  className="text-amber-300"
                  title="Pa check-out: aktiviteti i fundit i regjistruar"
                >
                  ~{formatTime(v.estimated_check_out_at)}
                </span>
              </span>
            );
          }
          return (
            <span>
              {formatTime(v.check_in_at)} – {formatTime(v.check_out_at)}
              <span className="block text-xs text-neutral-400">
                {formatMinutes(v.worked_minutes)}
              </span>
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "visits",
        header: "Vizitat dhe puna",
        size: 260,
        cell: ({ row }) => {
          const visits = row.original.verification?.visits || [];
          if (!visits.length) return "-";
          return (
            <ClampedCell
              lines={lines}
              title={visits.map((visit) => getEntryTitle(visit)).join(", ")}
            >
              <ul className="text-xs">
                {visits.map((visit) => (
                  <li key={visit.store_visit_id}>
                    {formatTime(visit.check_in_at)}–{formatTime(visit.check_out_at)}{" "}
                    {visit.entry_type === "market" ? (
                      getEntryTitle(visit)
                    ) : (
                      <EntryTypeBadge type={visit.entry_type} />
                    )}
                    {visit.duration_minutes !== null && (
                      <span className="text-neutral-400">
                        {" "}({formatMinutes(visit.duration_minutes)})
                      </span>
                    )}
                    {visit.entry_type === "market" && !visit.photos.length && (
                      <span className="text-amber-300"> pa foto</span>
                    )}
                    {visit.reason && (
                      <span className="text-neutral-400"> · Arsyeja: {visit.reason}</span>
                    )}
                    {visit.photos.map((photo) => (
                      <a
                        key={photo.store_visit_photo_id}
                        href={photo.photo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-1 text-sky-400 hover:underline"
                      >
                        📷
                      </a>
                    ))}
                  </li>
                ))}
              </ul>
            </ClampedCell>
          );
        },
      }),
      columnHelper.accessor("start_kilometers", {
        header: "KM Fillestar",
        size: 105,
        meta: { numeric: true },
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor("end_kilometers", {
        header: "KM Përfundimtar",
        size: 120,
        meta: { numeric: true },
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor("kilometers_driven", {
        header: "KM të Përshkuara",
        size: 120,
        meta: { numeric: true },
        cell: (info) => formatNumber(info.getValue()),
        footer: ({ table }) =>
          formatNumber(sumBy(table.getRowModel().rows, (r) => r.original.kilometers_driven)),
      }),
      columnHelper.accessor("fuel_liters", {
        header: "Karburanti (L)",
        size: 115,
        meta: { numeric: true },
        cell: (info) => formatNumber(info.getValue()),
        footer: ({ table }) =>
          formatNumber(sumBy(table.getRowModel().rows, (r) => r.original.fuel_liters)),
      }),
      columnHelper.accessor("fuel_cost", {
        header: "Kosto Karburanti",
        size: 125,
        meta: { numeric: true },
        cell: (info) => formatMoney(info.getValue()),
        footer: ({ table }) =>
          formatMoney(sumBy(table.getRowModel().rows, (r) => r.original.fuel_cost)),
      }),
      columnHelper.accessor((row) => getPricePerLiter(row.fuel_cost, row.fuel_liters), {
        id: "price_per_liter",
        header: "Çmimi / L",
        size: 100,
        meta: { numeric: true },
        cell: (info) => formatMoney(info.getValue()),
      }),
      columnHelper.accessor(
        (row) =>
          row.kilometers_driven && row.fuel_liters
            ? (row.fuel_liters / row.kilometers_driven) * 100
            : null,
        {
          id: "fuel_per_100km",
          header: "L / 100km",
          size: 100,
          meta: { numeric: true },
          cell: (info) => formatNumber(info.getValue()),
        }
      ),
      columnHelper.accessor("other_travel_cost", {
        header: "Shpenzime Tjera",
        size: 125,
        meta: { numeric: true },
        cell: (info) => formatMoney(info.getValue()),
        footer: ({ table }) =>
          formatMoney(sumBy(table.getRowModel().rows, (r) => r.original.other_travel_cost)),
      }),
      columnHelper.accessor("plan", {
        header: "Plani",
        size: 220,
        cell: (info) =>
          info.getValue() ? (
            <ClampedCell lines={lines} title={info.getValue() ?? undefined}>
              {info.getValue()}
            </ClampedCell>
          ) : (
            "-"
          ),
      }),
      columnHelper.accessor("summary", {
        header: "Përmbledhja",
        size: 220,
        cell: (info) =>
          info.getValue() ? (
            <ClampedCell lines={lines} title={info.getValue() ?? undefined}>
              {info.getValue()}
            </ClampedCell>
          ) : (
            "-"
          ),
      }),
      columnHelper.accessor("absence_reason", {
        header: "Arsyeja e Mungesës",
        size: 180,
        cell: (info) =>
          info.getValue() ? (
            <ClampedCell lines={lines} title={info.getValue() ?? undefined}>
              {info.getValue()}
            </ClampedCell>
          ) : (
            "-"
          ),
      }),
      columnHelper.accessor(
        (row) =>
          row.cities
            .map(
              (city) =>
                `${city.visit_order ?? "-"} ${city.city_name}${city.note ? ` (${city.note})` : ""}`
            )
            .join(", "),
        {
          id: "cities",
          header: "Qytetet",
          size: 180,
          cell: (info) =>
            info.getValue() ? (
              <ClampedCell lines={lines} title={info.getValue()}>
                {info.getValue()}
              </ClampedCell>
            ) : (
              "-"
            ),
        }
      ),
      columnHelper.display({
        id: "activities",
        header: "Aktivitetet",
        size: 220,
        cell: ({ row }) => {
          const activities = withDerivedStoreVisits(
            row.original.activities,
            row.original.verification?.visits ?? []
          );
          if (!activities.length) return "-";
          const text = activities
            .map((activity) => {
              const flags = [activity.planned ? "plan" : null, activity.completed ? "done" : null]
                .filter(Boolean)
                .join(", ");

              return `${getActivityLabel(activity.activity_type)}${
                flags ? ` [${flags}]` : ""
              }${activity.note ? ` - ${activity.note}` : ""}${
                activity.derived_visits ? ` (${activity.derived_visits})` : ""
              }`;
            })
            .join(" | ");
          return (
            <ClampedCell lines={lines} title={text}>
              {text}
            </ClampedCell>
          );
        },
      }),
      columnHelper.accessor("report_photo_count", {
        header: "Foto",
        size: 75,
        meta: { numeric: true },
        footer: ({ table }) =>
          formatNumber(sumBy(table.getRowModel().rows, (r) => r.original.report_photo_count)),
      }),
      columnHelper.accessor("podravka_facing_count", {
        header: "PPL Podravka",
        size: 110,
        meta: { numeric: true },
        footer: ({ table }) =>
          formatNumber(sumBy(table.getRowModel().rows, (r) => r.original.podravka_facing_count)),
      }),
      columnHelper.accessor("competitor_facing_count", {
        header: "PPL Konkurrenca",
        size: 125,
        meta: { numeric: true },
        footer: ({ table }) =>
          formatNumber(
            sumBy(table.getRowModel().rows, (r) => r.original.competitor_facing_count)
          ),
      }),
    ],
    [lines]
  );

  const columnOptions = useMemo(
    () =>
      columns.map((column) => ({
        id: (column.id ?? (column as { accessorKey?: string }).accessorKey) as string,
        label: String(column.header),
      })),
    [columns]
  );

  const numericIds = useMemo(
    () =>
      new Set(
        columns
          .filter((column) => (column.meta as { numeric?: boolean } | undefined)?.numeric)
          .map((column) => (column.id ?? (column as { accessorKey?: string }).accessorKey) as string)
      ),
    [columns]
  );

  const isVisible = (id: string) => prefs.visibility[id] !== false;
  const visibleCount = columnOptions.filter((column) => isVisible(column.id)).length;

  const setVisibilityAll = (visible: boolean) =>
    setPrefs((prev) => ({
      ...prev,
      visibility: Object.fromEntries(
        // Always keep the user and date columns so rows stay identifiable.
        columnOptions.map((column) => [
          column.id,
          visible || column.id === "user" || column.id === "work_date",
        ])
      ),
    }));

  const toolbarButton =
    "rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-800";

  return (
    <div>
      <ReportSummary summary={summary} total={total} />

      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <div className="relative" ref={menuRef}>
          <button type="button" className={toolbarButton} onClick={() => setMenuOpen((v) => !v)}>
            Kolonat ({visibleCount}/{columnOptions.length}) ▾
          </button>
          {menuOpen && (
            <div className="absolute left-0 z-30 mt-1 max-h-96 w-64 overflow-y-auto rounded-xl border border-neutral-700 bg-neutral-950 p-2 shadow-xl">
              <div className="mb-2 flex gap-2 border-b border-neutral-800 pb-2">
                <button
                  type="button"
                  className="text-xs text-sky-400 hover:underline"
                  onClick={() => setVisibilityAll(true)}
                >
                  Shfaq të gjitha
                </button>
                <button
                  type="button"
                  className="text-xs text-sky-400 hover:underline"
                  onClick={() => setVisibilityAll(false)}
                >
                  Fshih të gjitha
                </button>
                <button
                  type="button"
                  className="ml-auto text-xs text-neutral-400 hover:underline"
                  onClick={() => setPrefs((prev) => ({ ...prev, visibility: DEFAULT_HIDDEN }))}
                >
                  Parazgjedhje
                </button>
              </div>
              {columnOptions.map((column) => (
                <label
                  key={column.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-neutral-200 hover:bg-neutral-900"
                >
                  <input
                    type="checkbox"
                    checked={isVisible(column.id)}
                    onChange={(event) =>
                      setPrefs((prev) => ({
                        ...prev,
                        visibility: { ...prev.visibility, [column.id]: event.target.checked },
                      }))
                    }
                  />
                  {column.label}
                </label>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-neutral-300">
          Dendësia
          <select
            className="rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-white"
            value={prefs.density}
            onChange={(event) =>
              setPrefs((prev) => ({ ...prev, density: event.target.value as Density }))
            }
          >
            {(Object.keys(DENSITY_LABELS) as Density[]).map((density) => (
              <option key={density} value={density}>
                {DENSITY_LABELS[density]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-neutral-300">
          Teksti
          <select
            className="rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-white"
            value={prefs.clampLines}
            onChange={(event) =>
              setPrefs((prev) => ({ ...prev, clampLines: Number(event.target.value) }))
            }
          >
            {CLAMP_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={toolbarButton}
          onClick={() => setPrefs((prev) => ({ ...prev, sizing: {} }))}
          disabled={!Object.keys(prefs.sizing).length}
        >
          Rikthe gjerësitë
        </button>

        <span className="text-xs text-neutral-500">
          Tërhiq skajin e kolonës për ta zgjeruar · dyklik për ta rikthyer
        </span>
      </div>

      <BaseTable
        data={data}
        columns={columns}
        resizable
        showColumnFooters
        columnSizing={prefs.sizing}
        onColumnSizingChange={(sizing) => setPrefs((prev) => ({ ...prev, sizing }))}
        columnVisibility={prefs.visibility}
        cellPaddingClassName={DENSITY_PADDING[prefs.density]}
        cellClassName={(id) => (numericIds.has(id) ? numericCell : "")}
      />
    </div>
  );
};

export default WorkDayReportTable;
