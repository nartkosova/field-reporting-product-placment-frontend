import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  SortingState,
  ColumnDef,
  ColumnSizingState,
  VisibilityState,
} from "@tanstack/react-table";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ResizeHandle } from "./ResizeHandle";

interface Props<T> {
  data: T[];
  // Columns carry different value types; TanStack's own docs type a mixed
  // column array this way, and `unknown` rejects the typed accessor columns.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  customFooter?: (rows: T[]) => React.ReactNode;
  rowClassName?: string;
  cellClassName?: (colId: string) => string;
  // On by default: drag a header edge to change a column's width. Columns
  // with an explicit `size` start at that width (fixed layout). Otherwise the
  // table keeps its natural layout until the first drag, which freezes the
  // current widths and switches to a fixed layout.
  resizable?: boolean;
  columnSizing?: ColumnSizingState;
  onColumnSizingChange?: (sizing: ColumnSizingState) => void;
  columnVisibility?: VisibilityState;
  cellPaddingClassName?: string;
  // Render each column's `footer` (e.g. page totals) in a footer row.
  showColumnFooters?: boolean;
}

export const BaseTable = <T,>({
  data,
  columns,
  customFooter,
  rowClassName = "hover:bg-neutral-900",
  cellClassName = () => "",
  resizable = true,
  columnSizing,
  onColumnSizingChange,
  columnVisibility,
  cellPaddingClassName = "px-4 py-3",
  showColumnFooters = false,
}: Props<T>) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [localSizing, setLocalSizing] = useState<ColumnSizingState>({});
  const sizing = columnSizing ?? localSizing;
  const headerRefs = useRef(new Map<string, HTMLTableCellElement>());
  const frozenWidths = useRef<ColumnSizingState>({});

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnSizing: sizing,
      ...(columnVisibility ? { columnVisibility } : {}),
    },
    onSortingChange: setSorting,
    enableColumnResizing: resizable,
    columnResizeMode: "onChange",
    onColumnSizingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sizing) : updater;
      if (onColumnSizingChange) onColumnSizingChange(next);
      else setLocalSizing(next);
    },
    defaultColumn: { minSize: 60, maxSize: 900 },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasExplicitSizes = columns.some((column) => column.size !== undefined);
  const fixed = resizable && (hasExplicitSizes || Object.keys(sizing).length > 0);

  // First drag on a natural-width table: record what the browser laid out so
  // the switch to a fixed layout doesn't make columns jump.
  const freezeWidths = () => {
    if (fixed) return;
    const measured: ColumnSizingState = {};
    headerRefs.current.forEach((element, id) => {
      measured[id] = Math.round(element.getBoundingClientRect().width);
    });
    frozenWidths.current = measured;
    flushSync(() => {
      if (onColumnSizingChange) onColumnSizingChange(measured);
      else setLocalSizing(measured);
    });
  };

  return (
    <div className="overflow-x-auto border border-neutral-800 rounded-2xl shadow bg-[#0f0f0f]">
      <table
        className={`text-sm text-white ${
          fixed ? "table-fixed" : "w-full table-auto min-w-max"
        }`}
        style={fixed ? { width: table.getTotalSize() } : undefined}
      >
        <thead className="bg-neutral-900 text-gray-300">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className={`relative ${cellPaddingClassName} font-semibold text-left border-b border-neutral-800 cursor-pointer select-none ${
                    fixed ? "truncate" : ""
                  } ${cellClassName(header.column.id)}`}
                  style={fixed ? { width: header.getSize() } : undefined}
                  ref={(element) => {
                    if (element) headerRefs.current.set(header.column.id, element);
                    else headerRefs.current.delete(header.column.id);
                  }}
                  onClick={header.column.getToggleSortingHandler()}
                  title={
                    typeof header.column.columnDef.header === "string"
                      ? header.column.columnDef.header
                      : undefined
                  }
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext()
                  )}
                  {header.column.getIsSorted() === "asc" ? " ▲" : ""}
                  {header.column.getIsSorted() === "desc" ? " ▼" : ""}
                  {resizable && header.column.getCanResize() && (
                    <ResizeHandle
                      active={header.column.getIsResizing()}
                      onStart={(event) => {
                        freezeWidths();
                        header.getResizeHandler()(event);
                      }}
                      onReset={() => {
                        const id = header.column.id;
                        const frozen = frozenWidths.current[id];
                        if (header.column.columnDef.size === undefined && frozen) {
                          table.setColumnSizing((prev) => ({ ...prev, [id]: frozen }));
                        } else {
                          header.column.resetSize();
                        }
                      }}
                    />
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className={rowClassName}>
              {row.getVisibleCells().map((cell) => (
                <td
                  key={cell.id}
                  className={`${cellPaddingClassName} border-b border-neutral-800 ${
                    fixed ? "align-top overflow-hidden break-words" : ""
                  } ${cellClassName(cell.column.id)}`}
                  style={fixed ? { width: cell.column.getSize() } : undefined}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {showColumnFooters && (
          <tfoot className="bg-neutral-900 font-semibold text-gray-200">
            {table.getFooterGroups().map((footerGroup) => (
              <tr key={footerGroup.id}>
                {footerGroup.headers.map((header) => (
                  <td
                    key={header.id}
                    className={`${cellPaddingClassName} border-t border-neutral-700 truncate ${cellClassName(
                      header.column.id
                    )}`}
                    style={fixed ? { width: header.getSize() } : undefined}
                  >
                    {header.column.columnDef.footer
                      ? flexRender(header.column.columnDef.footer, header.getContext())
                      : null}
                  </td>
                ))}
              </tr>
            ))}
          </tfoot>
        )}
        {customFooter && (
          <tfoot className="bg-neutral-900 font-semibold text-gray-300">
            <tr>
              {customFooter(table.getRowModel().rows.map((r) => r.original))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};
