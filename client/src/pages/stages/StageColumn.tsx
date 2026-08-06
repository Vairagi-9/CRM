import {
  GripVertical,
  Edit2,
  Trash2,
  MoreVertical,
  FileStack,
} from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactElement } from "react";
import type { StageWithProjects } from "@/services/operations/stageAPI";

interface StageColumnProps {
  stage: StageWithProjects;
  icon: ReactElement;
  dragHandleProps: ButtonHTMLAttributes<HTMLButtonElement>;
  onEdit: () => void;
  onDelete: () => void;
  onManageTemplates?: () => void;
  canUpdate: boolean;
  canDelete: boolean;
  canManageTemplates?: boolean;
  canReorder: boolean;
  showProjectCount: boolean;
}

const StageColumn = ({
  stage,
  dragHandleProps,
  onEdit,
  onDelete,
  onManageTemplates,
  canUpdate,
  canDelete,
  canManageTemplates,
  canReorder,
  showProjectCount,
}: StageColumnProps) => {
  const [showMenu, setShowMenu] = useState(false);
  const projectCount = showProjectCount ? stage.projects.length : 0;

  return (
    <section className="w-full  mx-auto overflow-visible rounded-sm border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
      <header className="flex items-center justify-between gap-3 py-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          {canReorder && (
            <button
              {...dragHandleProps}
              type="button"
              className="cursor-grab active:cursor-grabbing rounded-full p-1 text-neutral-500 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <GripVertical size={16} />
            </button>
          )}
          
          <div className="min-w-0">
            <h2 className="font-semibold text-neutral-900 dark:text-white break-words">{stage.name}</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Order #{stage.order_number ?? "—"} 
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showProjectCount && (
            <span className="whitespace-nowrap rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              {projectCount} project{projectCount === 1 ? "" : "s"}
            </span>
          )}
          {(canUpdate || canDelete) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMenu((prev) => !prev)}
                className="p-1 rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <MoreVertical size={16} />
              </button>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-10 z-20 min-w-[140px] rounded-xl border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
                    {canManageTemplates && (
                      <button
                        onClick={() => {
                          onManageTemplates?.();
                          setShowMenu(false);
                        }}
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <FileStack size={14} />
                        Templates
                      </button>
                    )}
                    {canUpdate && (
                      <button
                        onClick={() => {
                          onEdit();
                          setShowMenu(false);
                        }}
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <Edit2 size={14} />
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => {
                          onDelete();
                          setShowMenu(false);
                        }}
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>
    </section>
  );
};

export default StageColumn;
