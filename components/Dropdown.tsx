import React from 'react';

// Define interfaces for options and groups to support structured dropdowns
interface DropdownOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
}

interface DropdownGroup {
  readonly label: string;
  readonly options: readonly DropdownOption[];
}

interface DropdownProps<T extends string> {
  label: string;
  // Allow either a flat list of options or a grouped list
  options: readonly DropdownOption[] | readonly DropdownGroup[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export const Dropdown = <T extends string,>({ label, options, value, onChange, className, icon, disabled = false }: DropdownProps<T>) => {
  
  // Type guard to check if options are grouped
  const isGrouped = (opts: readonly any[]): opts is readonly DropdownGroup[] => {
    return opts.length > 0 && 'options' in opts[0] && Array.isArray(opts[0].options);
  };
  
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-center mb-2">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
          {icon}
          {label}
        </label>
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        disabled={disabled}
        className="p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed"
      >
        {isGrouped(options)
          ? options.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <option key={option.value} value={option.value} title={option.description}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ))
          : (options as readonly DropdownOption[]).map((option) => (
              <option key={option.value} value={option.value} title={option.description}>
                {option.label}
              </option>
            ))}
      </select>
    </div>
  );
};