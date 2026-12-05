import { useEffect, useState } from "react";
import {
  RESIZE_BAR_ACTIVE,
  RESIZE_BAR_CLASS,
  RESIZE_BAR_IDLE,
  RESIZE_HANDLE_CLASS,
  RESIZE_TITLE,
} from "../components/BaseTable/ResizeHandle";

const HANDLE_ATTR = "data-resize-handle";
const MIN_WIDTH = 50;

// Column resizing for hand-written <table>s (BaseTable has it built in).
// Pass the returned callback ref to the <table> (works for tables that
// mount later, e.g. after data loads). Every header cell of the last header
// row gets the same always-visible grip as BaseTable. The table keeps its
// natural layout until the first drag, which freezes the current widths and
// switches to a fixed layout. Double-click a grip to restore that width.
export const useResizableTable = <T extends HTMLTableElement>() => {
  const [table, setTable] = useState<T | null>(null);

  useEffect(() => {
    if (!table) return;

    const frozen = new Map<HTMLTableCellElement, number>();
    let isFixed = false;

    const headerCells = () => {
      const rows = table.tHead?.rows;
      if (!rows?.length) return [];
      return Array.from(rows[rows.length - 1].cells).filter(
        (cell): cell is HTMLTableCellElement => cell.colSpan === 1
      );
    };

    const freeze = () => {
      if (isFixed) return;
      const all = Array.from(table.tHead?.rows ?? []).flatMap((row) => Array.from(row.cells));
      const widths = all.map((cell) => cell.getBoundingClientRect().width);
      all.forEach((cell, index) => {
        cell.style.width = `${widths[index]}px`;
        frozen.set(cell, widths[index]);
      });
      table.style.width = `${table.getBoundingClientRect().width}px`;
      table.style.minWidth = "0";
      table.style.tableLayout = "fixed";
      isFixed = true;
    };

    const attach = (cell: HTMLTableCellElement) => {
      if (cell.querySelector(`[${HANDLE_ATTR}]`)) return;
      if (getComputedStyle(cell).position === "static") cell.style.position = "relative";

      const handle = document.createElement("div");
      handle.setAttribute(HANDLE_ATTR, "");
      handle.setAttribute("role", "separator");
      handle.setAttribute("aria-orientation", "vertical");
      handle.title = RESIZE_TITLE;
      handle.className = RESIZE_HANDLE_CLASS;
      const bar = document.createElement("span");
      bar.className = `${RESIZE_BAR_CLASS} ${RESIZE_BAR_IDLE}`;
      handle.appendChild(bar);

      const start = (startX: number) => {
        freeze();
        const startWidth = cell.getBoundingClientRect().width;
        const startTable = table.getBoundingClientRect().width;
        bar.className = `${RESIZE_BAR_CLASS} ${RESIZE_BAR_ACTIVE}`;
        document.body.style.cursor = "col-resize";

        const move = (x: number) => {
          const width = Math.max(MIN_WIDTH, startWidth + x - startX);
          cell.style.width = `${width}px`;
          table.style.width = `${startTable + width - startWidth}px`;
        };
        const onMouseMove = (event: MouseEvent) => move(event.clientX);
        const onTouchMove = (event: TouchEvent) => move(event.touches[0].clientX);
        const stop = () => {
          bar.className = `${RESIZE_BAR_CLASS} ${RESIZE_BAR_IDLE}`;
          document.body.style.cursor = "";
          window.removeEventListener("mousemove", onMouseMove);
          window.removeEventListener("touchmove", onTouchMove);
          window.removeEventListener("mouseup", stop);
          window.removeEventListener("touchend", stop);
        };
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("touchmove", onTouchMove);
        window.addEventListener("mouseup", stop);
        window.addEventListener("touchend", stop);
      };

      handle.addEventListener("mousedown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        start(event.clientX);
      });
      handle.addEventListener("touchstart", (event) => {
        event.stopPropagation();
        start(event.touches[0].clientX);
      }, { passive: true });
      // Headers are often sort buttons; a grip click must not sort.
      handle.addEventListener("click", (event) => event.stopPropagation());
      handle.addEventListener("dblclick", (event) => {
        event.stopPropagation();
        const original = frozen.get(cell);
        if (original === undefined) return;
        const current = cell.getBoundingClientRect().width;
        cell.style.width = `${original}px`;
        table.style.width = `${table.getBoundingClientRect().width + original - current}px`;
      });

      cell.appendChild(handle);
    };

    const scan = () => headerCells().forEach(attach);
    scan();

    // Columns can change after data loads (dynamic headers); re-scan then.
    // A new column set also invalidates frozen widths, so go back to natural.
    const observer = new MutationObserver((mutations) => {
      const external = mutations.some((mutation) =>
        Array.from(mutation.addedNodes).some(
          (node) => !(node instanceof HTMLElement && node.hasAttribute(HANDLE_ATTR))
        )
      );
      if (!external) return;
      if (isFixed && headerCells().some((cell) => !frozen.has(cell))) {
        frozen.clear();
        table.style.width = "";
        table.style.minWidth = "";
        table.style.tableLayout = "";
        Array.from(table.tHead?.rows ?? [])
          .flatMap((row) => Array.from(row.cells))
          .forEach((cell) => (cell.style.width = ""));
        isFixed = false;
      }
      scan();
    });
    if (table.tHead) observer.observe(table.tHead, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [table]);

  return setTable;
};
