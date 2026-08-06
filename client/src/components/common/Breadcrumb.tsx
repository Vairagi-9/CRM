import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  path?: string;
  icon?: React.ReactNode;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = "" }) => {
  const mobileBackPath =
    [...items]
      .reverse()
      .find((item) => item.path)?.path ?? "/dashboard";

  return (
    <nav className={`flex min-w-0 items-center gap-1.5 overflow-x-auto overflow-y-hidden whitespace-nowrap hide-scrollbar text-sm ${className}`} aria-label="Breadcrumb">
      <Link
        to={mobileBackPath}
        className="flex shrink-0 items-center text-neutral-500 transition-colors hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:text-neutral-dark-700"
      >
        <ArrowLeft className="h-4 w-4 sm:hidden" />
        <Home className="hidden h-4 w-4 sm:block" />
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={index}>
            <ChevronRight className="w-4 h-4 shrink-0 text-neutral-400 dark:text-neutral-dark-500" />
            {isLast ? (
              <span className="flex shrink-0 items-center gap-1.5 text-base font-medium text-neutral-900 dark:text-neutral-dark-950">
                {item.icon && <span className="shrink-0 text-brand-600">{item.icon}</span>}
                <span>{item.label}</span>
              </span>
            ) : item.path ? (
              <Link
                to={item.path}
                className="flex shrink-0 items-center gap-1.5 text-base text-neutral-500 transition-colors hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:text-neutral-dark-700"
              >
                {item.icon && <span className="shrink-0">{item.icon}</span>}
                <span>{item.label}</span>
              </Link>
            ) : (
              <span className="flex shrink-0 items-center gap-1.5 text-neutral-500 dark:text-neutral-dark-500">
                {item.icon && <span className="shrink-0">{item.icon}</span>}
                <span>{item.label}</span>
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;
