import Modal from "@/components/common/Modal";
import { useState } from "react";
import type { Task, TaskStatus } from "@/store/taskSlice";
import { formatTaskStatus } from "./taskUiShared";

interface TaskReopenDialogProps {
  isOpen: boolean;
  task: Task | null;
  targetStatus: TaskStatus | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading?: boolean;
}

export default function TaskReopenDialog({
  isOpen,
  task,
  targetStatus,
  onClose,
  onConfirm,
  isLoading
}: TaskReopenDialogProps) {
  const [reason, setReason] = useState("");

  const handleConfirm = () => {
    if (!reason.trim()) return;
    onConfirm(reason.trim());
  };

  if (!task || !targetStatus) return null;

  return (
    <Modal isOpen={isOpen} onClose={isLoading ? () => {} : onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-neutral-900">
        <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
          Reopen Task
        </h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          You are moving <strong>{task.title}</strong> from Completed to {formatTaskStatus(targetStatus)}. Please provide a reason for reopening this task.
        </p>
        
        <div className="mt-4">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-900 placeholder-neutral-500 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-white dark:placeholder-neutral-500 dark:focus:border-brand-400 dark:focus:bg-neutral-900 dark:focus:ring-brand-400/10"
            placeholder="Enter reason..."
            rows={4}
            autoFocus
          />
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !reason.trim()}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {isLoading ? "Saving..." : "Confirm"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
