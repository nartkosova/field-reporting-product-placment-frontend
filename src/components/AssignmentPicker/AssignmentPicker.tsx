import { useId, useMemo, useState } from "react";
import LoadingSpinner from "../LoadingSpinner/LoadingSpinner";
import { useAssignments } from "../../hooks/useAssignments";
import { AssignmentItem, filterAssignmentItems } from "./assignmentState";

type Props = {
  title: string;
  searchLabel: string;
  emptyText: string;
  notice?: string;
  // Off for users who cannot hold markets: existing chips stay removable.
  canAdd?: boolean;
  loadAssigned: () => Promise<AssignmentItem[]>;
  loadOptions: () => Promise<AssignmentItem[]>;
  onAdd: (id: number) => Promise<unknown>;
  onRemove: (id: number) => Promise<unknown>;
};

export const AssignmentPicker = ({
  title,
  searchLabel,
  emptyText,
  notice,
  canAdd = true,
  loadAssigned,
  loadOptions,
  onAdd,
  onRemove,
}: Props) => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const {
    assigned,
    pending,
    options,
    isLoading,
    hasLoadError,
    reload,
    change,
  } = useAssignments({ loadAssigned, loadOptions, onAdd, onRemove });

  const assignedIds = useMemo(
    () => new Set(assigned.map((item) => item.id)),
    [assigned],
  );
  const visibleOptions = useMemo(
    () => filterAssignmentItems(options, query),
    [options, query],
  );
  const isSaving = Object.keys(pending).length > 0;

  return (
    <section className="card w-full space-y-4" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-white">
          {title}
          {!isLoading && !hasLoadError && (
            <span className="ml-2 text-sm font-normal text-neutral-400">
              {assigned.length}
            </span>
          )}
        </h3>
        <span role="status" className="text-xs text-neutral-400">
          {isSaving ? "Duke ruajtur..." : ""}
        </span>
      </div>

      {notice && <div className="notice-warning">{notice}</div>}

      {isLoading && (
        <div className="flex justify-center py-6">
          <LoadingSpinner size="sm" text="Duke ngarkuar..." />
        </div>
      )}

      {hasLoadError && (
        <div className="notice-error flex items-center justify-between gap-3">
          <span>Të dhënat nuk u ngarkuan.</span>
          <button
            type="button"
            onClick={reload}
            className="rounded-lg border border-red-800 px-3 py-2 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Provo përsëri
          </button>
        </div>
      )}

      {!isLoading && !hasLoadError && (
        <>
          {assigned.length ? (
            <ul className="flex flex-wrap gap-2">
              {assigned.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-800 pl-3 text-sm text-white"
                >
                  <span className="break-all">{item.label}</span>
                  <button
                    type="button"
                    aria-label={`Largo ${item.label}`}
                    disabled={item.id in pending}
                    onClick={() => change("remove", item)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-300 hover:bg-neutral-700 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-400">{emptyText}</p>
          )}

          {canAdd && (
            <div className="space-y-2">
              <label
                htmlFor={searchId}
                className="block text-sm font-medium text-gray-300"
              >
                {searchLabel}
              </label>
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Kërko..."
                className="w-full rounded border border-neutral-700 bg-neutral-900 p-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neutral-600"
              />

              {visibleOptions.length ? (
                <ul className="max-h-72 divide-y divide-neutral-800 overflow-y-auto rounded-xl border border-neutral-800">
                  {visibleOptions.map((item) => (
                    <li key={item.id}>
                      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 text-white hover:bg-neutral-800 has-[:focus-visible]:bg-neutral-800">
                        <input
                          type="checkbox"
                          checked={assignedIds.has(item.id)}
                          disabled={item.id in pending}
                          onChange={(event) =>
                            change(event.target.checked ? "add" : "remove", item)
                          }
                          className="h-5 w-5 shrink-0"
                        />
                        <span className="min-w-0 flex-1 break-words">
                          {item.label}
                        </span>
                        {item.detail && (
                          <span className="shrink-0 text-xs text-neutral-400">
                            {item.detail}
                          </span>
                        )}
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-neutral-400">
                  {options.length
                    ? "Nuk u gjet asnjë rezultat."
                    : "Nuk ka të dhëna."}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
