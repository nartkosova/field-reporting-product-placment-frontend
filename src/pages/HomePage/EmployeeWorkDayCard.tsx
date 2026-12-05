import { useEffect, useMemo, useRef, useState } from "react";
import { AxiosError } from "axios";
import workDayService from "../../services/workDayService";
import {
  WORK_ACTIVITY_TYPE_OPTIONS,
  WorkActivityType,
  WorkLogActivityInput,
  WorkLogDayCityInput,
  WorkLogDay,
  WorkLogDayInput,
  WorkLogStatus,
  VISIBLE_WORK_LOG_STATUS_OPTIONS,
  isWorkingStatus,
  getWorkLogStatusBadge,
  getWorkLogStatusLabel,
  WorkDayStoreVisit,
} from "../../types/workDayInterface";
import { formatTime } from "../../utils/attendance";
import { getEntryTitle } from "../../utils/workEntry";
import { EntryTypeBadge } from "../../components/EntryTypeSelector/EntryTypeBadge";
import {
  setActiveWorkDay,
  useActiveWorkDay,
} from "../../hooks/useActiveWorkDay";
import LoadingSpinner from "../../components/LoadingSpinner/LoadingSpinner";
import SubmitButton from "../../components/Buttons/SubmitButton";
import { useUser } from "../../hooks/useUser";
import ActionButton from "../../components/Buttons/ActionButtons";
import { isOnline } from "../../utils/cacheManager";
import { getLocalDateIso } from "../../utils/utils";
import { getQueuedWorkDayByDate, queueWorkDay } from "../../db/db";

type StarterFormState = {
  status: WorkLogStatus;
  plan: string;
  summary: string;
  absence_reason: string;
  start_kilometers: string;
  end_kilometers: string;
  fuel_cost: string;
  fuel_liters: string;
  other_travel_cost: string;
  cities: {
    city_name: string;
    visit_order: string;
    note: string;
  }[];
  activities: {
    activity_type: WorkActivityType;
    planned: boolean;
    completed: boolean;
    note: string;
  }[];
};

const createDefaultForm = (): StarterFormState => ({
  status: "planned_work",
  plan: "",
  summary: "",
  absence_reason: "",
  start_kilometers: "",
  end_kilometers: "",
  fuel_cost: "",
  fuel_liters: "",
  other_travel_cost: "",
  cities: [{ city_name: "", visit_order: "", note: "" }],
  activities: [
    {
      activity_type: "store_visit",
      planned: true,
      completed: false,
      note: "",
    },
  ],
});

const LAST_KILOMETERS_KEY = "lastKnownKilometers";

const StoreVisitList = ({ visits }: { visits: WorkDayStoreVisit[] }) => (
  <ul className="space-y-1 text-sm">
    {visits.map((visit) => (
      <li
        key={visit.store_visit_id}
        className="flex flex-wrap justify-between gap-x-3 text-neutral-300"
      >
        <span>
          {visit.entry_type === "market" ? (
            getEntryTitle(visit)
          ) : (
            <EntryTypeBadge type={visit.entry_type} />
          )}
        </span>
        <span className="tabular-nums text-neutral-400">
          {formatTime(visit.check_in_at)} –{" "}
          {visit.check_out_at
            ? formatTime(visit.check_out_at)
            : visit.entry_type === "market"
              ? "në market"
              : "në vazhdim"}
        </span>
        {visit.reason && (
          <span className="w-full text-neutral-400">
            Arsyeja: {visit.reason}
          </span>
        )}
      </li>
    ))}
  </ul>
);

const emptyCity = () => ({ city_name: "", visit_order: "", note: "" });

const emptyActivity = () => ({
  activity_type: "store_visit" as WorkActivityType,
  planned: true,
  completed: false,
  note: "",
});

const inputClass =
  "border border-neutral-700 bg-neutral-900 text-white p-2 rounded focus:outline-none focus:ring-2 focus:ring-neutral-600 placeholder-gray-500";

const statusOptions: { value: WorkLogStatus; label: string }[] =
  VISIBLE_WORK_LOG_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }));


const parseNumber = (value: string) => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

// "e premte, 5 dhjetor 2026" – parsed as a local date so it can't shift a day.
const formatLongDate = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat("sq-AL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
};

const getErrorMessage = (error: unknown) => {
  const axiosError = error as AxiosError<{ error?: string; message?: string }>;
  return (
    axiosError.response?.data?.error ||
    axiosError.response?.data?.message ||
    "Ndodhi një gabim. Provo përsëri."
  );
};

const mapDayToStarterForm = (day: WorkLogDay): StarterFormState => ({
  status: day.status,
  plan: day.plan || "",
  summary: day.summary || "",
  absence_reason: day.absence_reason || "",
  start_kilometers: day.start_kilometers?.toString() || "",
  end_kilometers: day.end_kilometers?.toString() || "",
  fuel_cost: day.fuel_cost?.toString() || "",
  fuel_liters: day.fuel_liters?.toString() || "",
  other_travel_cost: day.other_travel_cost?.toString() || "",
  cities: day.cities.length
    ? day.cities.map((city) => ({
        city_name: city.city_name,
        visit_order: city.visit_order?.toString() || "",
        note: city.note || "",
      }))
    : [emptyCity()],
  activities: day.activities.length
    ? day.activities.map((activity) => ({
        activity_type: activity.activity_type,
        planned: Boolean(activity.planned),
        completed: Boolean(activity.completed),
        note: activity.note || "",
      }))
    : [emptyActivity()],
});

const mapQueuedWorkDayToDay = (
  queuedDay: WorkLogDayInput,
  userId: number,
  workLogDayId: number | null,
): WorkLogDay => ({
  work_log_day_id: workLogDayId ?? 0,
  user_id: userId,
  user: "",
  role: "",
  work_date: queuedDay.work_date,
  status: queuedDay.status ?? "planned_work",
  plan: queuedDay.plan ?? null,
  summary: queuedDay.summary ?? null,
  absence_reason: queuedDay.absence_reason ?? null,
  start_kilometers: queuedDay.start_kilometers ?? null,
  end_kilometers: queuedDay.end_kilometers ?? null,
  kilometers_driven: queuedDay.kilometers_driven ?? null,
  fuel_cost: queuedDay.fuel_cost ?? null,
  fuel_liters: queuedDay.fuel_liters ?? null,
  other_travel_cost: queuedDay.other_travel_cost ?? null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  report_photo_count: 0,
  podravka_facing_count: 0,
  competitor_facing_count: 0,
  activity_count: queuedDay.activities?.length ?? 0,
  city_count: queuedDay.cities?.length ?? 0,
  activities: (queuedDay.activities ?? []).map((activity, index) => ({
    ...activity,
    work_log_activity_id: index + 1,
    work_log_day_id: workLogDayId ?? 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })),
  cities: (queuedDay.cities ?? []).map((city, index) => ({
    ...city,
    work_log_day_city_id: index + 1,
    work_log_day_id: workLogDayId ?? 0,
    created_at: new Date().toISOString(),
  })),
});

const buildPayload = (
  selectedDate: string,
  form: StarterFormState,
): WorkLogDayInput => {
  const isWorkDay = isWorkingStatus(form.status);
  const startKm = parseNumber(form.start_kilometers);
  const endKm = parseNumber(form.end_kilometers);
  const kilometersDriven =
    startKm !== null && endKm !== null && endKm >= startKm
      ? endKm - startKm
      : null;

  const cities: WorkLogDayCityInput[] = isWorkDay
    ? form.cities
        .filter((city) => city.city_name.trim() || city.note.trim())
        .map((city) => ({
          city_name: city.city_name.trim(),
          visit_order: parseNumber(city.visit_order),
          note: city.note.trim() || null,
        }))
    : [];

  const activities: WorkLogActivityInput[] = isWorkDay
    ? form.activities
        .filter(
          (activity) =>
            (activity.activity_type === "store_visit" ||
              activity.activity_type === "ppl" ||
              activity.activity_type === "photo_report") &&
            (activity.planned || activity.completed || activity.note.trim()),
        )
        .map((activity) => ({
          activity_type: activity.activity_type,
          planned: activity.planned,
          completed: activity.completed,
          note: activity.note.trim() || null,
        }))
    : [];

  return {
    work_date: selectedDate,
    status: form.status,
    plan: isWorkDay ? form.plan.trim() || null : null,
    summary: form.summary.trim() || null,
    absence_reason: isWorkDay ? null : form.absence_reason.trim() || null,
    start_kilometers: isWorkDay ? startKm : null,
    end_kilometers: isWorkDay ? endKm : null,
    kilometers_driven: isWorkDay ? kilometersDriven : null,
    fuel_cost: isWorkDay ? parseNumber(form.fuel_cost) : null,
    fuel_liters: isWorkDay ? parseNumber(form.fuel_liters) : null,
    other_travel_cost: isWorkDay ? parseNumber(form.other_travel_cost) : null,
    cities,
    activities,
  };
};

export const EmployeeWorkDayCard = () => {
  const { userId } = useUser();
  const activeWorkDay = useActiveWorkDay();
  const todayDate = getLocalDateIso();
  // Always open on today; other dates are one tap away.
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedDay, setSelectedDay] = useState<WorkLogDay | null>(null);
  const [form, setForm] = useState<StarterFormState>(createDefaultForm);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingKilometers, setIsLoadingKilometers] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const prefilledKilometersDateRef = useRef<string | null>(null);

  const isWorkDay = isWorkingStatus(form.status);
  // Store check-ins prove the market visits, so they mark "Vizite ne Market"
  // as done instead of a checkbox the employee ticks by hand.
  const workEntries = selectedDay?.store_visits ?? [];
  const storeVisits = workEntries.filter(
    (entry) => entry.entry_type === "market",
  );
  const otherEntries = workEntries.filter(
    (entry) => entry.entry_type !== "market",
  );
  const hasWorkDayStarterData = Boolean(
    isWorkDay && form.plan.trim() && form.start_kilometers.trim(),
  );
  const hasUnsavedChanges = useMemo(() => {
    if (!selectedDay) return false;
    return (
      JSON.stringify(form) !== JSON.stringify(mapDayToStarterForm(selectedDay))
    );
  }, [form, selectedDay]);
  const shouldExposeTodayActions = selectedDate === todayDate;

  useEffect(() => {
    if (!selectedDate) {
      setSelectedDay(null);
      setForm(createDefaultForm());
      setScreenError(null);
      setSuccessMessage(null);
      return;
    }

    let ignore = false;

    const loadDay = async () => {
      setIsLoading(true);
      setScreenError(null);

      try {
        const queuedDay = !isOnline()
          ? await getQueuedWorkDayByDate(selectedDate)
          : null;

        if (queuedDay) {
          if (ignore) return;

          const offlineDay = mapQueuedWorkDayToDay(
            queuedDay,
            userId ?? 0,
            activeWorkDay?.work_log_day_id ?? null,
          );
          setSelectedDay(offlineDay);
          setForm(mapDayToStarterForm(offlineDay));
          if (shouldExposeTodayActions) {
            setActiveWorkDay(
              isWorkingStatus(offlineDay.status)
                ? {
                    user_id: userId ?? offlineDay.user_id,
                    work_log_day_id: offlineDay.work_log_day_id || null,
                    work_date: offlineDay.work_date,
                    status: offlineDay.status,
                    selected_at: new Date().toISOString(),
                  }
                : null,
            );
          }
          return;
        }

        const days = await workDayService.listWorkDays({
          start_date: selectedDate,
          end_date: selectedDate,
        });

        if (ignore) return;

        if (days[0]) {
          const detail = await workDayService.getWorkDayById(
            days[0].work_log_day_id,
          );
          if (ignore) return;

          setSelectedDay(detail);
          setForm(mapDayToStarterForm(detail));
          if (shouldExposeTodayActions) {
            setActiveWorkDay(
              isWorkingStatus(detail.status)
                ? {
                    user_id: detail.user_id,
                    work_log_day_id: detail.work_log_day_id,
                    work_date: detail.work_date,
                    status: detail.status,
                    selected_at: new Date().toISOString(),
                  }
                : null,
            );
          }
        } else {
          setSelectedDay(null);
          setForm(createDefaultForm());
          if (shouldExposeTodayActions) {
            setActiveWorkDay(null);
          }
        }
      } catch (error) {
        if (!ignore) {
          setScreenError(getErrorMessage(error));
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    loadDay();

    return () => {
      ignore = true;
    };
  }, [
    selectedDate,
    activeWorkDay?.work_date,
    activeWorkDay?.work_log_day_id,
    shouldExposeTodayActions,
    userId,
  ]);

  // Carry the previous day's odometer reading into an empty start field, for
  // new days and for saved days that are missing it. It waits for the day to
  // finish loading (loading resets the form and would wipe the value) and runs
  // once per day, so clearing the field to correct it does not refill it.
  const kilometerPrefillKey = selectedDate
    ? `${selectedDate}:${selectedDay?.work_log_day_id ?? "new"}`
    : null;
  const needsKilometerPrefill =
    isWorkDay && !form.start_kilometers.trim() && !form.end_kilometers.trim();

  useEffect(() => {
    if (
      !kilometerPrefillKey ||
      !userId ||
      isLoading ||
      !needsKilometerPrefill
    ) {
      return;
    }

    if (prefilledKilometersDateRef.current === kilometerPrefillKey) {
      return;
    }

    let ignore = false;

    const applyKilometers = (value: string) =>
      setForm((prev) =>
        prev.start_kilometers.trim() || prev.end_kilometers.trim()
          ? prev
          : { ...prev, start_kilometers: value },
      );

    const loadLatestKilometers = async () => {
      setIsLoadingKilometers(true);

      try {
        // Only earlier days count: today's own row is what is being filled.
        const previousDay = new Date(`${selectedDate}T00:00:00`);
        previousDay.setDate(previousDay.getDate() - 1);
        const latest = await workDayService.getLatestKilometers({
          up_to_date: getLocalDateIso(previousDay),
        });

        if (ignore) return;
        prefilledKilometersDateRef.current = kilometerPrefillKey;

        const kilometerValue =
          latest?.end_kilometers != null
            ? String(latest.end_kilometers)
            : latest?.start_kilometers != null
              ? String(latest.start_kilometers)
              : "";

        if (!kilometerValue) return;

        localStorage.setItem(LAST_KILOMETERS_KEY, kilometerValue);
        applyKilometers(kilometerValue);
      } catch {
        // Offline: fall back to the last reading this device saw.
        if (ignore) return;
        prefilledKilometersDateRef.current = kilometerPrefillKey;
        const cached = localStorage.getItem(LAST_KILOMETERS_KEY);
        if (cached) applyKilometers(cached);
      } finally {
        if (!ignore) {
          setIsLoadingKilometers(false);
        }
      }
    };

    loadLatestKilometers();

    return () => {
      ignore = true;
    };
  }, [
    kilometerPrefillKey,
    selectedDate,
    userId,
    isLoading,
    needsKilometerPrefill,
  ]);

  const saveStarterData = async (event?: React.FormEvent) => {
    event?.preventDefault();

    if (!selectedDate || !userId) {
      setScreenError("Përdoruesi nuk u gjet. Provo përsëri.");
      return;
    }

    setIsSaving(true);
    setScreenError(null);
    setSuccessMessage(null);

    try {
      const payload = buildPayload(selectedDate, form);
      const latestReading = payload.end_kilometers ?? payload.start_kilometers;
      if (latestReading != null) {
        localStorage.setItem(LAST_KILOMETERS_KEY, String(latestReading));
      }
      if (!isOnline()) {
        await queueWorkDay(payload);
        const offlineDay = mapQueuedWorkDayToDay(
          payload,
          userId,
          activeWorkDay?.work_log_day_id ?? null,
        );
        setSelectedDay(offlineDay);
        setForm(mapDayToStarterForm(offlineDay));
        setActiveWorkDay({
          user_id: userId,
          work_log_day_id: activeWorkDay?.work_log_day_id ?? null,
          work_date: payload.work_date,
          status: payload.status ?? "planned_work",
          selected_at: new Date().toISOString(),
        });
        setSuccessMessage("U ruajt në pajisje – do dërgohet kur të ketë internet.");
        return;
      }

      const response =
        selectedDay && selectedDay.work_log_day_id
          ? await workDayService.updateWorkDay(
              selectedDay.work_log_day_id,
              payload,
            )
          : await workDayService.createWorkDay(payload);

      setSelectedDay(response);
      setForm(mapDayToStarterForm(response));
      setActiveWorkDay({
        user_id: response.user_id,
        work_log_day_id: response.work_log_day_id,
        work_date: response.work_date,
        status: response.status,
        selected_at: new Date().toISOString(),
      });
      setSuccessMessage(
        selectedDay
          ? "Ndryshimet u ruajtën."
          : isWorkingStatus(response.status)
            ? "Dita filloi. Zgjidh marketin më poshtë dhe vazhdo."
            : "Dita u ruajt.",
      );
    } catch (error) {
      setScreenError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const yesterdayDate = (() => {
    const date = new Date(`${todayDate}T00:00:00`);
    date.setDate(date.getDate() - 1);
    return getLocalDateIso(date);
  })();

  const changeDate = (date: string) => {
    if (!date || date === selectedDate) return;
    setSelectedDate(date);
    setShowDetails(false);
    setSuccessMessage(null);
  };

  const getActivity = (type: WorkActivityType) =>
    form.activities.find((activity) => activity.activity_type === type);

  const updateActivity = (
    type: WorkActivityType,
    patch: Partial<StarterFormState["activities"][number]>,
  ) =>
    setForm((prev) => {
      const exists = prev.activities.some((a) => a.activity_type === type);
      return {
        ...prev,
        activities: exists
          ? prev.activities.map((a) =>
              a.activity_type === type ? { ...a, ...patch } : a,
            )
          : [
              ...prev.activities,
              { ...emptyActivity(), activity_type: type, planned: false, ...patch },
            ],
      };
    });

  const updateCity = (index: number, patch: Partial<StarterFormState["cities"][number]>) =>
    setForm((prev) => ({
      ...prev,
      cities: prev.cities.map((city, itemIndex) =>
        itemIndex === index ? { ...city, ...patch } : city,
      ),
    }));

  const startKm = parseNumber(form.start_kilometers);
  const endKm = parseNumber(form.end_kilometers);
  const drivenKm =
    startKm !== null && endKm !== null && endKm >= startKm ? endKm - startKm : null;
  const endKmTooLow = startKm !== null && endKm !== null && endKm < startKm;
  const isSavedWorkDay = Boolean(selectedDay && isWorkDay && hasWorkDayStarterData);
  // A started day collapses to a summary so the home page stays short.
  const collapsed = isSavedWorkDay && !hasUnsavedChanges && !showDetails;
  const visitedCities = form.cities.filter((city) => city.city_name.trim()).length;

  const statusChipClass = (active: boolean) =>
    `rounded-xl border px-3 py-2 text-sm transition-colors ${
      active
        ? "border-white bg-white text-black font-semibold"
        : "border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
    }`;

  const dateChipClass = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm transition-colors ${
      active
        ? "border-white bg-white text-black font-semibold"
        : "border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
    }`;

  const toggleClass = (active: boolean, tone: "plan" | "done") =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${
      active
        ? tone === "done"
          ? "border-green-600 bg-green-950/60 text-green-300"
          : "border-sky-600 bg-sky-950/60 text-sky-300"
        : "border-neutral-700 text-neutral-400 hover:bg-neutral-800"
    }`;

  return (
    <div className="card w-full space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Dita e Punës</h2>
          <p className="mt-0.5 text-sm capitalize text-neutral-400">
            {formatLongDate(selectedDate)}
            {selectedDate === todayDate && " · sot"}
          </p>
        </div>
        {selectedDay && (
          <span
            className={`rounded-full border px-3 py-1 text-xs ${getWorkLogStatusBadge(
              selectedDay.status,
            )}`}
          >
            {getWorkLogStatusLabel(selectedDay.status)}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={dateChipClass(selectedDate === todayDate)}
          onClick={() => changeDate(todayDate)}
        >
          Sot
        </button>
        <button
          type="button"
          className={dateChipClass(selectedDate === yesterdayDate)}
          onClick={() => changeDate(yesterdayDate)}
        >
          Dje
        </button>
        <label
          className={`${dateChipClass(
            selectedDate !== todayDate && selectedDate !== yesterdayDate,
          )} relative cursor-pointer`}
        >
          {selectedDate !== todayDate && selectedDate !== yesterdayDate
            ? selectedDate
            : "Tjetër datë"}
          <input
            type="date"
            value={selectedDate}
            max={todayDate}
            onChange={(event) => changeDate(event.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label="Zgjidh datën"
          />
        </label>
      </div>

      {isLoading && (
        <div className="flex justify-center py-6">
          <LoadingSpinner size="sm" text="Duke ngarkuar ditën..." />
        </div>
      )}

      {screenError && <div className="notice-error">{screenError}</div>}

      {successMessage && <div className="notice-success">{successMessage}</div>}

      {!isLoading && collapsed && (
        <div className="card-inset space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-neutral-500">KM fillestar</p>
              <p className="font-semibold text-white tabular-nums">
                {form.start_kilometers || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">KM përfundimtar</p>
              <p className="font-semibold text-white tabular-nums">
                {form.end_kilometers || "–"}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Vizita në market</p>
              <p className="font-semibold text-white tabular-nums">{storeVisits.length}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Qytete</p>
              <p className="font-semibold text-white tabular-nums">{visitedCities}</p>
            </div>
          </div>
          <p className="line-clamp-2 text-sm text-neutral-300" title={form.plan}>
            <span className="text-neutral-500">Plani: </span>
            {form.plan}
          </p>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => setShowDetails(true)}
              variant="secondary"
              scrollToTop={false}
            >
              {form.end_kilometers ? "Shiko / edito ditën" : "Mbyll ditën (KM, karburant, përmbledhje)"}
            </ActionButton>
          </div>
        </div>
      )}

      {!isLoading && !collapsed && selectedDate && (
        <form onSubmit={saveStarterData} className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-200">Çfarë dite është?</p>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={statusChipClass(form.status === option.value)}
                  onClick={() => setForm((prev) => ({ ...prev, status: option.value }))}
                  aria-pressed={form.status === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {isWorkDay ? (
            <>
              <div className="card-inset space-y-3">
                <p className="font-semibold text-white">Fillimi i ditës</p>
                <div className="space-y-1">
                  <label className="text-sm text-gray-300" htmlFor="wd-plan">
                    Plani i ditës
                  </label>
                  <textarea
                    id="wd-plan"
                    value={form.plan}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, plan: event.target.value }))
                    }
                    placeholder="p.sh. Vizita në Prishtinë dhe Fushë Kosovë"
                    className={`w-full ${inputClass} min-h-20`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm text-gray-300" htmlFor="wd-start-km">
                    Kilometrazhi fillestar
                  </label>
                  <input
                    id="wd-start-km"
                    inputMode="decimal"
                    value={form.start_kilometers}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, start_kilometers: event.target.value }))
                    }
                    placeholder="p.sh. 125400"
                    className={`w-full ${inputClass}`}
                  />
                  <p className="text-xs text-neutral-500">
                    {isLoadingKilometers && !form.start_kilometers.trim()
                      ? "Duke kërkuar kilometrazhin e fundit..."
                      : "Plotësohet automatikisht nga dita e kaluar – ndryshoje nëse nuk përputhet."}
                  </p>
                </div>
              </div>

              {hasWorkDayStarterData && selectedDay && (
                <>
                  <div className="card-inset space-y-3">
                    <p className="font-semibold text-white">Mbyllja e ditës</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-sm text-gray-300" htmlFor="wd-end-km">
                          Kilometrazhi përfundimtar
                        </label>
                        <input
                          id="wd-end-km"
                          inputMode="decimal"
                          value={form.end_kilometers}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, end_kilometers: event.target.value }))
                          }
                          placeholder="Në fund të ditës"
                          className={`w-full ${inputClass} ${endKmTooLow ? "border-red-600" : ""}`}
                        />
                        <p className={`text-xs ${endKmTooLow ? "text-red-300" : "text-neutral-500"}`}>
                          {endKmTooLow
                            ? "Më i vogël se kilometrazhi fillestar."
                            : drivenKm !== null
                              ? `${drivenKm} km të përshkuara sot`
                              : "Opsionale deri në fund të ditës."}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm text-gray-300" htmlFor="wd-fuel-cost">
                          Karburanti (€)
                        </label>
                        <input
                          id="wd-fuel-cost"
                          inputMode="decimal"
                          value={form.fuel_cost}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, fuel_cost: event.target.value }))
                          }
                          placeholder="Opsionale"
                          className={`w-full ${inputClass}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm text-gray-300" htmlFor="wd-fuel-l">
                          Karburanti (litra)
                        </label>
                        <input
                          id="wd-fuel-l"
                          inputMode="decimal"
                          value={form.fuel_liters}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, fuel_liters: event.target.value }))
                          }
                          placeholder="Opsionale"
                          className={`w-full ${inputClass}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm text-gray-300" htmlFor="wd-other-cost">
                          Shpenzime tjera udhëtimi (€)
                        </label>
                        <input
                          id="wd-other-cost"
                          inputMode="decimal"
                          value={form.other_travel_cost}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, other_travel_cost: event.target.value }))
                          }
                          placeholder="Opsionale"
                          className={`w-full ${inputClass}`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm text-gray-300" htmlFor="wd-summary">
                        Përmbledhja
                      </label>
                      <textarea
                        id="wd-summary"
                        value={form.summary}
                        onChange={(event) =>
                          setForm((prev) => ({ ...prev, summary: event.target.value }))
                        }
                        placeholder="Si shkoi dita?"
                        className={`w-full ${inputClass} min-h-20`}
                      />
                    </div>
                  </div>

                  <div className="card-inset space-y-3">
                    <p className="font-semibold text-white">Qytetet</p>
                    {form.cities.map((city, index) => (
                      <div key={`city-${index}`} className="flex gap-2">
                        <span className="flex w-6 shrink-0 items-center justify-center text-xs text-neutral-500">
                          {index + 1}.
                        </span>
                        <input
                          value={city.city_name}
                          onChange={(event) => updateCity(index, { city_name: event.target.value })}
                          placeholder="Qyteti"
                          className={`min-w-0 flex-1 ${inputClass}`}
                        />
                        <input
                          value={city.note}
                          onChange={(event) => updateCity(index, { note: event.target.value })}
                          placeholder="Shënim (opsional)"
                          className={`min-w-0 flex-1 ${inputClass}`}
                        />
                        {form.cities.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                cities: prev.cities.filter((_, itemIndex) => itemIndex !== index),
                              }))
                            }
                            aria-label="Largo qytetin"
                            className="shrink-0 rounded border border-neutral-700 px-3 text-neutral-400 hover:text-red-300"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, cities: [...prev.cities, emptyCity()] }))
                      }
                      className="text-sm text-sky-400 hover:underline"
                    >
                      + Shto qytet
                    </button>
                  </div>

                  <div className="card-inset space-y-3">
                    <p className="font-semibold text-white">Aktivitetet</p>
                    {WORK_ACTIVITY_TYPE_OPTIONS.map((option) => {
                      const activity = getActivity(option.value);
                      const doneByCheckIn =
                        option.value === "store_visit" && storeVisits.length > 0;
                      return (
                        <div
                          key={option.value}
                          className="space-y-2 rounded-xl border border-neutral-800 p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="mr-auto text-sm text-gray-200">{option.label}</span>
                            <button
                              type="button"
                              className={toggleClass(Boolean(activity?.planned), "plan")}
                              onClick={() =>
                                updateActivity(option.value, { planned: !activity?.planned })
                              }
                            >
                              {activity?.planned ? "✓ " : ""}I planifikuar
                            </button>
                            {doneByCheckIn ? (
                              <span className={toggleClass(true, "done")}>
                                ✓ Kryer (check-in)
                              </span>
                            ) : (
                              <button
                                type="button"
                                className={toggleClass(Boolean(activity?.completed), "done")}
                                onClick={() =>
                                  updateActivity(option.value, { completed: !activity?.completed })
                                }
                              >
                                {activity?.completed ? "✓ " : ""}Kryer
                              </button>
                            )}
                          </div>
                          {(activity?.planned || activity?.completed || activity?.note) && (
                            <input
                              value={activity?.note ?? ""}
                              onChange={(event) =>
                                updateActivity(option.value, { note: event.target.value })
                              }
                              placeholder="Shënim (opsional)"
                              className={`w-full ${inputClass}`}
                            />
                          )}
                          {doneByCheckIn && <StoreVisitList visits={storeVisits} />}
                        </div>
                      );
                    })}
                    {otherEntries.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-neutral-800 p-3">
                        <p className="text-sm text-gray-200">Punë jashtë marketit</p>
                        <StoreVisitList visits={otherEntries} />
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="card-inset space-y-1">
              <label className="text-sm text-gray-300" htmlFor="wd-reason">
                Arsyeja (opsionale)
              </label>
              <textarea
                id="wd-reason"
                value={form.absence_reason}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, absence_reason: event.target.value }))
                }
                placeholder="Shëno diçka nëse duhet"
                className={`w-full ${inputClass} min-h-20`}
              />
            </div>
          )}

          {(!selectedDay || hasUnsavedChanges) && (
            <div className="sticky bottom-2 z-10 space-y-2">
              {isWorkDay && !hasWorkDayStarterData && (
                <p className="text-center text-xs text-amber-200">
                  Plotëso planin dhe kilometrazhin fillestar për të filluar ditën.
                </p>
              )}
              <SubmitButton
                loading={isSaving}
                disabled={(isWorkDay && !hasWorkDayStarterData) || endKmTooLow}
                variant={selectedDay ? "primary" : "success"}
                label={
                  selectedDay
                    ? "Ruaj ndryshimet"
                    : isWorkDay
                      ? "Fillo ditën"
                      : `Ruaj si ${getWorkLogStatusLabel(form.status)}`
                }
                loadingLabel="Duke ruajtur..."
                className="h-12 text-base font-semibold shadow-lg"
              />
            </div>
          )}

          {isSavedWorkDay && !hasUnsavedChanges && (
            <button
              type="button"
              onClick={() => setShowDetails(false)}
              className="w-full text-center text-sm text-neutral-400 hover:underline"
            >
              Mbyll detajet
            </button>
          )}
        </form>
      )}
    </div>
  );
};
