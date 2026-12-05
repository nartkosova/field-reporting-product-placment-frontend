import { useCallback, useEffect, useState } from "react";
import GenericReportHeader from "../../components/BaseTableHeader/BaseTableHeader";
import { useUser } from "../../hooks/useUser";
import userService from "../../services/userService";
import workDayService from "../../services/workDayService";
import { DetailedWorkDayReportRow } from "../../types/workDayReportInterface";
import {
  VISIBLE_WORK_LOG_STATUS_OPTIONS,
  getWorkLogStatusLabel as getStatusLabel,
} from "../../types/workDayInterface";
import { DetailedWorkDayReportSummary } from "../../types/workDayReportInterface";
import { getActivityLabel, getPricePerLiter } from "./workDayReportUtils";
import WorkDayReportTable from "./WorkDayReportTable";
import { withDerivedStoreVisits, FLAG_LABELS, STATUS_STYLES, formatMinutes, formatTime } from "../../utils/attendance";
import { getEntryTitle } from "../../utils/workEntry";

const exportCsv = (rows: DetailedWorkDayReportRow[]) => {
  const columns = [
    "Perdoruesi",
    "Data",
    "Kategoria",
    "Verifikimi",
    "Check-in",
    "Check-out",
    "Ore pune",
    "Ne market",
    "Pune tjeter",
    "Pune private",
    "Vizita",
    "Vizita me foto",
    "Paralajmerime",
    "Detajet e vizitave",
    "KM Fillestar",
    "KM Perfundimtar",
    "KM te Pershkuara",
    "Karburanti (L)",
    "Kosto Karburanti (EUR)",
    "Cmimi / L (EUR)",
    "L / 100km",
    "Shpenzime Tjera (EUR)",
    "Plani",
    "Permbledhja",
    "Arsyeja e mungeses",
    "Qytetet",
    "Aktivitetet",
    "Foto",
    "PPL Podravka",
    "PPL Konkurrenca",
  ];

  const escapeCsvValue = (value: string | number | null | undefined) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csvRows = rows.map((row) => [
    row.user,
    row.work_date,
    getStatusLabel(row.status),
    row.verification ? STATUS_STYLES[row.verification.verification_status].label : "",
    formatTime(row.verification?.check_in_at),
    row.verification?.check_out_at
      ? formatTime(row.verification.check_out_at)
      : row.verification?.estimated_check_out_at
      ? `~${formatTime(row.verification.estimated_check_out_at)} (pa check-out)`
      : "-",
    formatMinutes(row.verification?.worked_minutes),
    row.verification ? formatMinutes(row.verification.in_store_minutes) : "",
    row.verification ? formatMinutes(row.verification.other_work_minutes) : "",
    row.verification ? formatMinutes(row.verification.private_work_minutes) : "",
    row.verification?.visit_count ?? "",
    row.verification?.photo_visit_count ?? "",
    (row.verification?.flags || []).map((flag) => FLAG_LABELS[flag]).join(", "),
    (row.verification?.visits || [])
      .map(
        (visit) =>
          `${formatTime(visit.check_in_at)}-${formatTime(visit.check_out_at)} ${getEntryTitle(visit)} (${
            visit.entry_type === "market"
              ? `foto: ${visit.photos.map((photo) => photo.photo_url).join(" ") || "-"}`
              : `arsyeja: ${visit.reason || "-"}`
          })`
      )
      .join(" | "),
    row.start_kilometers,
    row.end_kilometers,
    row.kilometers_driven,
    row.fuel_liters,
    row.fuel_cost,
    getPricePerLiter(row.fuel_cost, row.fuel_liters)?.toFixed(3) ?? "",
    row.kilometers_driven && row.fuel_liters
      ? ((row.fuel_liters / row.kilometers_driven) * 100).toFixed(2)
      : "",
    row.other_travel_cost,
    row.plan,
    row.summary,
    row.absence_reason,
    row.cities
      .map(
        (city) =>
          `${city.visit_order ?? "-"} ${city.city_name}${
            city.note ? ` (${city.note})` : ""
          }`
      )
      .join(", "),
    withDerivedStoreVisits(row.activities, row.verification?.visits ?? [])
      .map((activity) => {
        const flags = [
          activity.planned ? "plan" : null,
          activity.completed ? "done" : null,
        ]
          .filter(Boolean)
          .join(", ");

        return `${getActivityLabel(activity.activity_type)}${
          flags ? ` [${flags}]` : ""
        }${activity.note ? ` - ${activity.note}` : ""}${
          activity.derived_visits ? ` (${activity.derived_visits})` : ""
        }`;
      })
      .join(" | "),
    row.report_photo_count,
    row.podravka_facing_count,
    row.competitor_facing_count,
  ]);

  const csv = [columns, ...csvRows]
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "raporti-i-dites-se-punes.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const WorkDayReportHeader = () => {
  const { user, userRole } = useUser();
  const [users, setUsers] = useState<Array<{ user_id: number; user: string }>>([]);
  const [summary, setSummary] = useState<DetailedWorkDayReportSummary | undefined>();
  const [total, setTotal] = useState(0);


  useEffect(() => {
    const loadUsers = async () => {
      const userList = await userService.getAllUsersWithAdmin();
      setUsers(userList);
    };

    loadUsers();
  }, []);

  const fetchData = useCallback(
    async (
      pageSize: number,
      offset: number,
      filters: Record<string, string | number | boolean | string[] | number[] | boolean[]>
    ) => {
      const result = await workDayService.getDetailedWorkDayReport(pageSize, offset, filters);
      // Totals depend only on the filters, so the CSV export's fetch of
      // every row yields the same values.
      setSummary(result.summary);
      setTotal(result.total);
      return result;
    },
    []
  );

  return (
    <div className="py-4">
      <GenericReportHeader<DetailedWorkDayReportRow>
        title="Raporti i Dites se Punes"
        filtersConfig={[
          {
            key: "user_id",
            options: users.map((u) => ({
              value: String(u.user_id),
              label: u.user,
            })),
            placeholder: "Zgjidh perdoruesin",
          },
          {
            key: "status",
            options: VISIBLE_WORK_LOG_STATUS_OPTIONS.map((status) => ({
              value: status.value,
              label: getStatusLabel(status.value),
            })),
            placeholder: "Zgjidh kategorinë",
          },
        ]}
        fetchData={fetchData}
        renderTable={(data) => (
          <WorkDayReportTable data={data} summary={summary} total={total} />
        )}
        exportCsv={exportCsv}
        user={user}
        userRole={userRole}
      />
    </div>
  );
};

export default WorkDayReportHeader;
