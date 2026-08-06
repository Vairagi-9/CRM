import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { X, Loader2 } from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import {
  useUpdateFileContactMutation,
  type FileContactItem,
} from "@/services/operations/salesImport/api";

interface FormValues {
  name: string;
  company_name: string;
  designation: string;
  email: string;
  phone_no: string;
  city: string;
  state: string;
  pin: string;
  notes: string;
}

interface Props {
  open: boolean;
  contact: FileContactItem | null;
  onClose: () => void;
}

export default function EditFileContactDrawer({ open, contact, onClose }: Props) {
  const { mutateAsync, isPending } = useUpdateFileContactMutation();
  const [metadataText, setMetadataText] = useState("");
  const [metadataError, setMetadataError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>();

  useEffect(() => {
    if (!open || !contact) return;
    reset({
      name: contact.name ?? "",
      company_name: contact.company_name ?? "",
      designation: contact.designation ?? "",
      email: (contact.email ?? []).join(", "),
      phone_no: (contact.phone_no ?? []).join(", "),
      city: contact.city ?? "",
      state: contact.state ?? "",
      pin: contact.pin ?? "",
      notes: contact.notes ?? "",
    });
    setMetadataText(
      contact.metadata ? JSON.stringify(contact.metadata, null, 2) : "",
    );
    setMetadataError("");
  }, [open, contact, reset]);

  if (!open || !contact) return null;

  const handleMetadataChange = (val: string) => {
    setMetadataText(val);
    if (!val.trim()) {
      setMetadataError("");
      return;
    }
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed) || typeof parsed !== "object" || parsed === null) {
        setMetadataError("Metadata must be a JSON object, not an array or primitive.");
      } else {
        setMetadataError("");
      }
    } catch {
      setMetadataError("Invalid JSON — please fix the syntax.");
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (metadataError) return;

    let metadata: Record<string, unknown> | null = null;
    if (metadataText.trim()) {
      try {
        metadata = JSON.parse(metadataText) as Record<string, unknown>;
      } catch {
        setMetadataError("Invalid JSON — please fix the syntax.");
        return;
      }
    }

    const parseList = (val: string) =>
      val.split(",").map((s) => s.trim()).filter(Boolean);

    await mutateAsync({
      id: contact.id,
      name: values.name.trim() || null,
      company_name: values.company_name.trim() || null,
      designation: values.designation.trim() || null,
      email: parseList(values.email),
      phone_no: parseList(values.phone_no),
      city: values.city.trim() || null,
      state: values.state.trim() || null,
      pin: values.pin.trim() || null,
      notes: values.notes.trim() || null,
      metadata,
    });
    onClose();
  };

  const fieldCls = "h-11 rounded-xl text-sm";

  return createPortal(
    <div className="fixed inset-0 z-50 bg-neutral-900/35 backdrop-blur-sm dark:bg-neutral-950/70">
      <div className="absolute inset-0" aria-hidden onClick={onClose} />
      <aside className="fixed top-0 right-0 bottom-0 flex h-dvh w-full max-w-[460px] flex-col border-l border-neutral-200 bg-white px-5 pb-5 pt-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-neutral-700 dark:bg-neutral-900 dark:shadow-[0_32px_90px_rgba(0,0,0,0.5)] md:px-6 md:pb-6">
        <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-4 pt-4 dark:border-neutral-700">
          <div>
            <h2 className="text-[18px] font-semibold text-neutral-900 dark:text-neutral-100">Edit Contact</h2>
            <p className="mt-1 text-[13px] text-neutral-500 dark:text-neutral-400">Update contact details below.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="h-10 w-10 rounded-xl p-0"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <form className="flex-1 space-y-4 overflow-y-auto pr-1" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="Contact name"
              className={fieldCls}
              {...register("name", { maxLength: { value: 255, message: "Max 255 characters" } })}
              errors={errors.name}
            />
            <Input
              label="Company"
              placeholder="Company name"
              className={fieldCls}
              {...register("company_name", { maxLength: { value: 255, message: "Max 255 characters" } })}
              errors={errors.company_name}
            />
            <Input
              label="Designation"
              placeholder="Designation"
              className={fieldCls}
              {...register("designation", { maxLength: { value: 150, message: "Max 150 characters" } })}
              errors={errors.designation}
            />
            <Input
              label="Email(s)"
              placeholder="Comma-separated emails"
              className={fieldCls}
              {...register("email")}
              errors={errors.email}
            />
            <Input
              label="Phone(s)"
              placeholder="Comma-separated phones"
              className={fieldCls}
              {...register("phone_no")}
              errors={errors.phone_no}
            />
            <Input
              label="City"
              placeholder="City"
              className={fieldCls}
              {...register("city", { maxLength: { value: 100, message: "Max 100 characters" } })}
              errors={errors.city}
            />
            <Input
              label="State"
              placeholder="State"
              className={fieldCls}
              {...register("state", { maxLength: { value: 100, message: "Max 100 characters" } })}
              errors={errors.state}
            />
            <Input
              label="PIN"
              placeholder="PIN code"
              className={fieldCls}
              {...register("pin", { maxLength: { value: 20, message: "Max 20 characters" } })}
              errors={errors.pin}
            />
          </div>

          <TextArea
            label="Notes"
            placeholder="Add notes..."
            className="min-h-[80px] rounded-xl border border-neutral-200 bg-white px-3 py-3 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            {...register("notes", { maxLength: { value: 2000, message: "Max 2000 characters" } })}
            errors={errors.notes}
          />

          {/* Metadata JSON editor */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                Metadata
                <span className="ml-1.5 text-[11px] font-normal text-neutral-400">(JSON object)</span>
              </label>
              {metadataText.trim() && !metadataError && (
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">Valid JSON ✓</span>
              )}
            </div>
            <textarea
              value={metadataText}
              onChange={(e) => handleMetadataChange(e.target.value)}
              placeholder={'{\n  "key": "value"\n}'}
              rows={8}
              spellCheck={false}
              className={`w-full rounded-xl border px-3 py-3 font-mono text-xs leading-relaxed outline-none transition-colors focus:ring-2 focus:ring-brand-500 dark:bg-neutral-800 dark:text-neutral-100 ${
                metadataError
                  ? "border-red-400 bg-red-50 dark:border-red-500 dark:bg-red-950/20"
                  : "border-neutral-200 bg-white dark:border-neutral-700"
              }`}
            />
            {metadataError && (
              <p className="text-xs font-medium text-red-500 dark:text-red-400">{metadataError}</p>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-700">
            <Button type="button" variant="secondary" className="h-12 flex-1 rounded-xl" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="btn-primary h-12 flex-1 rounded-xl text-white"
              disabled={isPending || Boolean(metadataError)}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : "Save Changes"}
            </Button>
          </div>
        </form>
      </aside>
    </div>,
    document.body,
  );
}
