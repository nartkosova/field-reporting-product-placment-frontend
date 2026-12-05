import { ReactNode, useLayoutEffect, useRef, useState } from "react";

// Shows at most `lines` lines of a cell and offers a toggle when the content
// is longer, so long notes and visit lists don't blow up row height or width.
// `lines = 0` shows everything.
const LINE_HEIGHT_EM = 1.25;

const ClampedCell = ({
  children,
  lines,
  title,
}: {
  children: ReactNode;
  lines: number;
  title?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      setOverflows(lines > 0 && element.scrollHeight > element.clientHeight + 1);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [lines, children]);

  const clamped = lines > 0 && !expanded;

  return (
    <div>
      <div
        ref={ref}
        title={clamped && overflows ? title : undefined}
        className="overflow-hidden break-words"
        style={{
          lineHeight: `${LINE_HEIGHT_EM}em`,
          maxHeight: clamped ? `${lines * LINE_HEIGHT_EM}em` : undefined,
        }}
      >
        {children}
      </div>
      {lines > 0 && (overflows || expanded) && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setExpanded((value) => !value);
          }}
          className="mt-0.5 text-xs text-sky-400 hover:underline"
        >
          {expanded ? "Më pak" : "Më shumë"}
        </button>
      )}
    </div>
  );
};

export default ClampedCell;
