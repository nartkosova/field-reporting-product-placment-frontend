import { DetailedWorkDayReportRow } from "../../types/workDayReportInterface";

export const getActivityLabel = (
  type: DetailedWorkDayReportRow["activities"][number]["activity_type"]
) => {
  switch (type) {
    case "ppl":
      return "PPL";
    case "photo_report":
      return "Raport me Foto";
    case "store_visit":
      return "Vizitë në Market";
  }
};

// `work_date` is a date-only field. Parse it as a local calendar date so it
// cannot shift to the previous day for users west of UTC.
export const formatWorkDate = (workDate: string) => {
  const [year, month, day] = workDate.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) return workDate;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
};

const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const moneyFormat = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatNumber = (value: number | null | undefined) =>
  value === null || value === undefined ? "-" : numberFormat.format(value);

export const formatMoney = (value: number | null | undefined) =>
  value === null || value === undefined ? "-" : `${moneyFormat.format(value)} €`;

// Price per litre, only when both values are present and meaningful.
export const getPricePerLiter = (
  fuelCost: number | null | undefined,
  fuelLiters: number | null | undefined
) =>
  fuelCost !== null && fuelCost !== undefined && fuelLiters ? fuelCost / fuelLiters : null;

export const sumBy = <T,>(rows: T[], pick: (row: T) => number | null | undefined) =>
  rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
