
import React from "react";
export interface PillTab {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

interface PillTabsProps {
  tabs: PillTab[];
  selected: string;
  onChange: (key: string) => void;
  className?: string;
  size?: "md" | "sm" | "xs";
  nowrap?: boolean;
}

const PillTabs: React.FC<PillTabsProps> = ({
  tabs,
  selected,
  onChange,
  className = "",
  size = "md",
  nowrap = false,
}) => {
  const tabSizeClass =
    size === "xs"
      ? "gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px]"
      : size === "sm"
      ? "gap-1.5 rounded-xl px-3 py-1.5 text-[13px]"
      : "gap-2 rounded-2xl px-4 py-2 text-sm";

  return (
    <div className={`card flex ${nowrap ? "flex-nowrap" : "flex-wrap"} gap-2 rounded-[24px] p-2 ${className}`}>
      {tabs.map((tab) => {
        const active = selected === tab.key;

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`inline-flex shrink-0 items-center font-medium transition-all ${tabSizeClass} ${
              active
                ? "bg-brand-500 text-white shadow-[0_8px_20px_rgba(233,113,36,0.25)]"
                : "hover:bg-[color:var(--cool-grey-00)]"
            }`}
          >
            {tab.icon ? <span className="flex h-4 w-4 items-center justify-center">{tab.icon}</span> : null}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default PillTabs;
