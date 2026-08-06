import { createPortal } from "react-dom";
import { X, Ticket } from "lucide-react";
import TicketForm, { type TicketFormValues } from "./AddTicket";
import Button from "@/components/common/Button";

interface Props {
  open:           boolean;
  onClose:        () => void;
  initialValues?: Partial<TicketFormValues>;
  isEdit?:        boolean;
  ticketId?:      string; // required when isEdit === true
}

const TicketFormPanel = ({ open, onClose, initialValues, isEdit = false, ticketId }: Props) => {
  if (!open) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm z-[100]"
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        className="fixed top-0 right-0 h-full w-[min(24rem,100vw)] z-[101] flex flex-col
          shadow-2xl border-l border-neutral-200 dark:border-neutral-dark-300
          bg-white dark:bg-neutral-dark-100"
        role="dialog"
      >
        {/* ── Header ── */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b
          border-neutral-200 dark:border-neutral-dark-300">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950">
              <Ticket className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h2 className="font-semibold text-base text-neutral-900 dark:text-neutral-dark-950">
                {isEdit ? "Edit Ticket" : "New Ticket"}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-dark-500 mt-0.5">
                {isEdit ? "Update ticket details" : "Fill in the details below"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl transition-colors
              text-neutral-500 dark:text-neutral-dark-500
              hover:text-neutral-700 dark:hover:text-neutral-dark-900
              hover:bg-neutral-100 dark:hover:bg-neutral-dark-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-5 py-5 custom-scrollbar">
          <TicketForm
            onClose={onClose}
            initialValues={initialValues}
            isEdit={isEdit}
            ticketId={ticketId}
          />
        </div>

        {/* ── Pinned footer ── */}
        <div className="shrink-0 flex justify-end gap-3 px-5 py-4 border-t
          border-neutral-200 dark:border-neutral-dark-300
          bg-white dark:bg-neutral-dark-100">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1 rounded-lg text-sm font-medium transition-colors
              text-neutral-600 dark:text-neutral-dark-900
              hover:bg-neutral-100 dark:hover:bg-neutral-dark-200"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="ticket-form"
            className="flex-1 rounded-lg text-sm font-medium transition-colors
              bg-brand-600 hover:bg-brand-700 text-white
              disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isEdit ? "Update Ticket" : "Create Ticket"}
          </Button>
        </div>
      </div>
    </>,
    document.body
  );
};

export default TicketFormPanel;