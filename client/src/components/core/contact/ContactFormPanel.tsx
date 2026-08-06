import { useMemo } from "react";
import { createPortal } from "react-dom";
import { Users, X } from "lucide-react";
import ContactForm, { type ContactFormValues } from "./Contactform";
import { useGetContactByIdQuery } from "@/services/operations/contactAPI";

interface Props {
  open: boolean;
  onClose: () => void;
  initialValues?: Partial<ContactFormValues>;
  isEdit?: boolean;
  contactId?: string;
  defaultContactType?: "my_contact" | "orgnization";
  showAccessibilityField?: boolean;
  onSuccess?: (contact: { id: string; contact_type: string | null | undefined }) => void;
}

const resolveContactFormType = (
  contactType: string | null | undefined,
  fallback?: ContactFormValues["contact_type"],
): ContactFormValues["contact_type"] => {
  if (contactType === "my_contact") {
    return "my_contact";
  }

  if (contactType === "organization" || contactType === "orgnization") {
    return "orgnization";
  }

  return fallback ?? "my_contact";
};

const resolveContactSource = (
  source: string | null | undefined,
  fallback?: ContactFormValues["source"],
): ContactFormValues["source"] => (
  source === "file" || source === "form" ? source : (fallback ?? "form")
);

const ContactFormPanel = ({
  open,
  onClose,
  initialValues,
  isEdit = false,
  contactId,
  defaultContactType,
  showAccessibilityField = false,
  onSuccess,
}: Props) => {
  const { data: contactDetails } = useGetContactByIdQuery(
    open && isEdit && contactId ? contactId : undefined,
    {
      contact_type: defaultContactType,
    },
  );

  const resolvedInitialValues = useMemo<Partial<ContactFormValues> | undefined>(() => {
    if (!isEdit) {
      return initialValues;
    }

    if (!contactDetails) {
      return initialValues;
    }

    return {
      ...initialValues,
      first_name: contactDetails.first_name ?? initialValues?.first_name ?? "",
      name: contactDetails.name ?? initialValues?.name ?? "",
      company_id: contactDetails.company_id ?? initialValues?.company_id ?? "",
      company_name: contactDetails.company_name ?? initialValues?.company_name ?? "",
      designation: contactDetails.designation ?? initialValues?.designation ?? "",
      notes: contactDetails.notes ?? contactDetails.description ?? initialValues?.notes ?? "",
      description: contactDetails.description ?? contactDetails.notes ?? initialValues?.description ?? "",
      contact_type: resolveContactFormType(
        contactDetails.contact_type,
        initialValues?.contact_type ?? defaultContactType,
      ),
      metadata:
        contactDetails.metadata !== undefined
          ? (contactDetails.metadata as ContactFormValues["metadata"])
          : initialValues?.metadata,
      source: resolveContactSource(contactDetails.source, initialValues?.source),
      emails: contactDetails.emails ?? initialValues?.emails ?? [],
      phone_numbers: contactDetails.phone_numbers ?? initialValues?.phone_numbers ?? [],
      city: contactDetails.address?.city ?? contactDetails.city ?? initialValues?.city ?? "",
      state: contactDetails.address?.state ?? contactDetails.state ?? initialValues?.state ?? "",
      postal_code: contactDetails.address?.pin_code ?? initialValues?.postal_code ?? "",
      accessibility: contactDetails.accessibility ?? initialValues?.accessibility ?? [],
    };
  }, [contactDetails, defaultContactType, initialValues, isEdit]);

  if (!open) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm dark:bg-black/60"
        onClick={onClose}
        aria-hidden
      />

      <div
        className="fixed right-0 top-0 z-[101] flex h-full w-[min(24rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
        role="dialog"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-dark-300">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-950">
              <Users className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">
                {isEdit ? "Edit Contact" : "New Contact"}
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-dark-500">
                {isEdit ? "Update contact details" : "Fill in the details below"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:bg-neutral-dark-200 dark:hover:text-neutral-dark-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-5 py-5">
          <ContactForm
            onClose={onClose}
            initialValues={resolvedInitialValues}
            isEdit={isEdit}
            contactId={contactId}
            defaultContactType={defaultContactType}
            showAccessibilityField={showAccessibilityField}
            onSuccess={onSuccess}
          />
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-neutral-200 bg-white px-5 py-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="contact-form"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isEdit ? "Update Contact" : "Create Contact"}
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default ContactFormPanel;
export type { ContactFormValues };
