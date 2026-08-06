import Button from "@/components/common/Button";
import type { ReactNode } from "react";

export interface ModuleViewToggleOption<T extends string = string> {
  key: T;
  label: string;
  icon: ReactNode;
}

interface ModuleViewToggleProps<T extends string = string> {
  options: ModuleViewToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export default function ModuleViewToggle<T extends string = string>({
  options,
  value,
  onChange,
  className = "",
}: ModuleViewToggleProps<T>) {
  return (
    <div
      className={`card grid rounded-xl p-1 sm:inline-flex ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => (
        <Button
          key={option.key}
          type="button"
          variant={value === option.key ? "primary" : "secondary"}
          className={`${value === option.key ? "btn-primary text-white" : ""} h-9 justify-center rounded-lg border-0 px-3.5 text-[13px]`}
          onClick={() => onChange(option.key)}
        >
          {option.icon}
          {option.label}
        </Button>
      ))}
    </div>
  );
}
