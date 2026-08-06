import React, { useEffect, useMemo, useState } from "react";
import { FileText, Paperclip, UploadCloud, X } from "lucide-react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import FileUpload from "@/components/common/FileUpload";
import Input from "@/components/common/Input";
import SidePanel from "@/components/common/SidePanel";
import TextArea from "@/components/common/TextArea";
import { getErrorMessage } from "@/services/api";
import {
  type AnnouncementItem,
  type AnnouncementPriority,
  uploadAnnouncementFile,
  useCreateAnnouncementMutation,
  useUpdateAnnouncementMutation,
} from "./api";

const PRIORITY_OPTIONS = [
  { value: "normal", label: "Medium" },
  { value: "high", label: "High" },
  { value: "low", label: "Low" },
];

type AnnouncementCreateFormState = {
  title: string;
  content: string;
  priority: AnnouncementPriority;
  existingFiles: string[];
  newFiles: File[];
};

const initialFormState: AnnouncementCreateFormState = {
  title: "",
  content: "",
  priority: "normal",
  existingFiles: [],
  newFiles: [],
};

const loadPriorityOptions = async (inputValue: string): Promise<Option[]> => {
  const normalizedInput = inputValue.trim().toLowerCase();

  return PRIORITY_OPTIONS.filter((option) =>
    !normalizedInput || option.label.toLowerCase().includes(normalizedInput),
  );
};

interface AnnouncementCreatePanelProps {
  open: boolean;
  onClose: () => void;
  announcement?: AnnouncementItem | null;
  onCreated?: (announcementId: string) => void;
  onUpdated?: (announcementId: string) => void;
}

const AnnouncementCreatePanel: React.FC<AnnouncementCreatePanelProps> = ({
  open,
  onClose,
  announcement,
  onCreated,
  onUpdated,
}) => {
  const createAnnouncementMutation = useCreateAnnouncementMutation();
  const updateAnnouncementMutation = useUpdateAnnouncementMutation();
  const [form, setForm] = useState<AnnouncementCreateFormState>(initialFormState);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; content?: string }>({});
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);

  const isEditMode = Boolean(announcement?.id);
  const panelTitle = isEditMode ? "Edit Announcement" : "New Announcement";

  const populatedFormState = useMemo<AnnouncementCreateFormState>(
    () => ({
      title: announcement?.title ?? "",
      content: announcement?.content ?? "",
      priority: announcement?.priority ?? "normal",
      existingFiles: Array.isArray(announcement?.files) ? announcement.files : [],
      newFiles: [],
    }),
    [announcement],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm(isEditMode ? populatedFormState : initialFormState);
    setFormError("");
    setFieldErrors({});
    setIsUploadingFiles(false);
  }, [open, isEditMode, populatedFormState]);

  const updateForm = <K extends keyof AnnouncementCreateFormState>(
    key: K,
    value: AnnouncementCreateFormState[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const resetAndClose = () => {
    setForm(initialFormState);
    setFormError("");
    setFieldErrors({});
    setIsUploadingFiles(false);
    onClose();
  };

  const isSubmitting =
    createAnnouncementMutation.isPending ||
    updateAnnouncementMutation.isPending ||
    isUploadingFiles;

  const removeExistingFile = (filePath: string) => {
    updateForm(
      "existingFiles",
      form.existingFiles.filter((currentPath) => currentPath !== filePath),
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const title = form.title.trim();
    const content = form.content.trim();

    const errors: { title?: string; content?: string } = {};
    if (title.length < 3) errors.title = "Title must be at least 3 characters.";
    if (content.length < 3) errors.content = "Message must be at least 3 characters.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    try {
      setIsUploadingFiles(true);
      const uploadedFiles = await Promise.all(
        form.newFiles.map((file) => uploadAnnouncementFile(file)),
      );
      setIsUploadingFiles(false);

      const files = [...form.existingFiles, ...uploadedFiles];

      const response = isEditMode && announcement?.id
        ? await updateAnnouncementMutation.mutateAsync({
            announcementId: announcement.id,
            title,
            content,
            priority: form.priority,
            files,
          })
        : await createAnnouncementMutation.mutateAsync({
            title,
            content,
            priority: form.priority,
            visibility_type: "all",
            files,
          });

      setForm(initialFormState);
      setFormError("");
      setFieldErrors({});
      onClose();

      if (response.data?.id) {
        if (isEditMode) {
          onUpdated?.(response.data.id);
        } else {
          onCreated?.(response.data.id);
        }
      }
    } catch (error) {
      setIsUploadingFiles(false);
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <SidePanel open={open} onClose={resetAndClose} title={panelTitle}>
      <form className="space-y-5" onSubmit={handleSubmit}>
        
          <Input
            label="Title"
            star
            value={form.title}
            onChange={(event) => {
              updateForm("title", event.target.value);
              if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="Title"
            className="rounded-2xl"
            errors={fieldErrors.title ? { message: fieldErrors.title } : undefined}
          />

          <TextArea
            label="Message"
            star
            rows={7}
            value={form.content}
            onChange={(event) => {
              updateForm("content", event.target.value);
              if (fieldErrors.content) setFieldErrors((prev) => ({ ...prev, content: undefined }));
            }}
            placeholder="Write the update"
            className="rounded-2xl"
            errors={fieldErrors.content ? { message: fieldErrors.content } : undefined}
          />

          <AsyncSelect
            label="Priority"
            loadOptions={loadPriorityOptions}
            value={PRIORITY_OPTIONS.find((option) => option.value === form.priority) ?? null}
            onChange={(option) => {
              const selectedOption = Array.isArray(option) ? option[0] : option;
              updateForm("priority", (selectedOption?.value || "normal") as AnnouncementPriority);
            }}
            placeholder="Select priority"
            isClearable={false}
          />
        

        <section className="space-y-4 rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-950/30 dark:text-brand-300">
              <Paperclip className="h-4.5 w-4.5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Attach files
              </h4>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Add PDFs, images, or supporting files if needed.
              </p>
            </div>
          </div>

          <FileUpload
            label="Files"
            multiple
            value={form.newFiles}
            onChange={(files) => updateForm("newFiles", files)}
            accept={{
              "image/*": [],
              "application/pdf": [],
              "application/msword": [],
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [],
              "application/vnd.ms-excel": [],
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [],
              "text/plain": [],
            }}
          />

          {form.existingFiles.length > 0 ? (
            <div className="rounded-2xl bg-neutral-50 px-4 py-3 dark:bg-neutral-950/50">
              <div className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-200">
                Attached files
              </div>
              <div className="flex flex-wrap gap-2">
                {form.existingFiles.map((filePath, index) => (
                  <div
                    key={`${filePath}-${index}`}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                  >
                    <Paperclip className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {filePath.split("/").filter(Boolean).pop() || `File ${index + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeExistingFile(filePath)}
                      className="rounded-full p-0.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                      aria-label="Remove file"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {form.newFiles.length > 0 ? (
            <div className="rounded-2xl bg-neutral-50 px-4 py-3 dark:bg-neutral-950/50">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-200">
                <UploadCloud className="h-4 w-4" />
                {form.newFiles.length} new file{form.newFiles.length === 1 ? "" : "s"} ready
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                This post goes to everyone
              </h4>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Comments stay open so the team can reply on the post.
              </p>
            </div>
          </div>
        </section>

        {formError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
            {formError}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-11 rounded-xl border-neutral-200 px-4 dark:border-neutral-700 dark:text-neutral-100"
            onClick={resetAndClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="rounded-xl h-11 flex-1"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {isUploadingFiles ? "Uploading..." : isEditMode ? "Save changes" : "Publish"}
          </Button>
        </div>
      </form>
    </SidePanel>
  );
};

export default AnnouncementCreatePanel;
