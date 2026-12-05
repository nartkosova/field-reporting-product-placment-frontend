import type { MouseEvent, TouchEvent } from "react";

// Always-visible grip on a header's right edge. Drag to resize, double-click
// to restore the column's starting width.
export const RESIZE_HANDLE_CLASS =
  "group/resize absolute right-0 top-0 z-10 flex h-full w-3 cursor-col-resize touch-none select-none items-center justify-center";
export const RESIZE_BAR_CLASS = "h-3/5 w-0.5 rounded-full transition-colors";
export const RESIZE_BAR_IDLE = "bg-neutral-600 group-hover/resize:bg-sky-400";
export const RESIZE_BAR_ACTIVE = "bg-sky-400";
export const RESIZE_TITLE = "Tërhiq për të ndryshuar gjerësinë · dyklik për ta rikthyer";

export const ResizeHandle = ({
  active,
  onStart,
  onReset,
}: {
  active: boolean;
  onStart: (event: MouseEvent | TouchEvent) => void;
  onReset: () => void;
}) => (
  <div
    role="separator"
    aria-orientation="vertical"
    aria-label="Ndrysho gjerësinë e kolonës"
    title={RESIZE_TITLE}
    className={RESIZE_HANDLE_CLASS}
    onMouseDown={onStart}
    onTouchStart={onStart}
    onClick={(event) => event.stopPropagation()}
    onDoubleClick={(event) => {
      event.stopPropagation();
      onReset();
    }}
  >
    <span className={`${RESIZE_BAR_CLASS} ${active ? RESIZE_BAR_ACTIVE : RESIZE_BAR_IDLE}`} />
  </div>
);
