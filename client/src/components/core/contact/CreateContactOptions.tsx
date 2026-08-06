import { FileText, Upload } from "lucide-react";
import { X } from "lucide-react";

interface CreateContactOptionsProps {
  open: boolean;
  onClose: () => void;
  onSelectForm: () => void;
  onSelectImport: () => void;
}

const options = [
  {
    key: "form",
    icon: FileText,
    title: "Fill Form",
    description: "Manually enter contact details",
  },
  {
    key: "import",
    icon: Upload,
    title: "Import",
    description: "Import contacts using a template file",
  },
];

const CreateContactOptions = ({
  open,
  onClose,
  onSelectForm,
  onSelectImport,
}: CreateContactOptionsProps) => {
  if (!open) return null;

  const handlers: Record<string, () => void> = {
    form: onSelectForm,
    import: onSelectImport,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 dark:bg-black/35 backdrop-blur-[6px]">
      <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 shadow-xl w-full max-w-sm overflow-hidden flex flex-col bg-white dark:bg-neutral-800 backdrop-blur-md">
        
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-neutral-200 dark:border-neutral-700/80 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Create Contact
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <X className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
          </button>
        </div>

        {/* Options */}
        <div className="p-4 flex flex-col gap-2">
          {options.map(({ key, icon: Icon, title, description }) => (
            <button
              key={key}
              onClick={handlers[key]}
              className="flex items-center gap-4 px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/50 hover:border-brand-400 dark:hover:border-brand-500 transition-all duration-150 text-left group"
            >
              <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center shrink-0 group-hover:bg-brand-100 dark:group-hover:bg-brand-800/40 transition-colors">
                <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                  {title}
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {description}
                </span>
              </div>
            </button>
          ))}
        </div>

      </div>
    </div>
  );
};

export default CreateContactOptions;
