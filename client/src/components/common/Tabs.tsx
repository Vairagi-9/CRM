import React from 'react';

interface Tab {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  selected: string;
  onChange: (key: string) => void;
  className?: string;
  iconOnly?: boolean;
}

const Tabs: React.FC<TabsProps> = ({ tabs, selected, onChange, className = '', iconOnly = false }) => {
  return (
    <div className={`flex flex-nowrap rounded-lg items-center border border-neutral-200 dark:border-neutral-dark-300 bg-white dark:bg-neutral-dark-100 p-1 ${className}`}>
      {tabs.map(tab => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          aria-selected={selected === tab.key}
          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-dark-100
            ${selected === tab.key
              ? 'bg-brand-600 text-white shadow-card-md scale-[1.02]'
              : 'text-neutral-700 dark:text-neutral-dark-900 hover:bg-brand-50 dark:hover:bg-neutral-dark-200'}
            ${iconOnly ? 'w-8 h-8 p-0 md:w-9 md:h-9' : ''}
          `}
          style={{ minWidth: iconOnly ? 0 : undefined }}
        >
          {tab.icon && <span className="w-5 h-5 flex items-center justify-center">{tab.icon}</span>}
          {!iconOnly && tab.label}
        </button>
      ))}
    </div>
  );
};

export default Tabs; 