import { useId } from "react";
import {
  WORK_ENTRY_TYPE_OPTIONS,
  WorkEntryType,
} from "../../utils/workEntry";

type Props = {
  value: WorkEntryType;
  onChange: (value: WorkEntryType) => void;
  disabled?: boolean;
};

export const EntryTypeSelector = ({ value, onChange, disabled }: Props) => {
  const name = useId();

  return (
    <fieldset disabled={disabled} className="disabled:opacity-50">
      <legend className="sr-only">Lloji i punës</legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-neutral-800 bg-neutral-900 p-1">
        {WORK_ENTRY_TYPE_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-12 cursor-pointer items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white ${
              value === option.value
                ? "bg-neutral-100 text-black"
                : "text-neutral-300 hover:bg-neutral-800"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
};
