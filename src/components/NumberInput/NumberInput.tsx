import { ChangeEvent } from "react";
import { sanitizeDecimal, sanitizeInteger, toDisplay } from "../../utils/decimal";

type NumberInputProps = {
  id: string;
  /** Plain number string with a dot, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  unit: string;
  integer?: boolean;
  placeholder?: string;
  className?: string;
};

export const NumberInput = ({
  id,
  value,
  onChange,
  unit,
  integer = false,
  placeholder,
  className = "",
}: NumberInputProps) => {
  const display = toDisplay(value, integer);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const next = integer ? sanitizeInteger(input.value) : sanitizeDecimal(input.value);
    const nextDisplay = next === null ? display : toDisplay(next, integer);

    // Rewrite the text here and keep the cursor in place; leaving it to React
    // would move the cursor to the end when correcting a digit mid-number.
    if (input.value !== nextDisplay) {
      const fromEnd = input.value.length - (input.selectionStart ?? input.value.length);
      const caret = Math.max(0, nextDisplay.length - fromEnd);
      input.value = nextDisplay;
      input.setSelectionRange(caret, caret);
    }

    if (next !== null && nextDisplay !== display) onChange(next);
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode={integer ? "numeric" : "decimal"}
        autoComplete="off"
        value={display}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full ${className}`}
        style={{ paddingRight: "3rem" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-neutral-400"
      >
        {unit}
      </span>
    </div>
  );
};
