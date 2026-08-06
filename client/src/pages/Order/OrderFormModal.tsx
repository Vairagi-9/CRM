import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Package, Paperclip, Plus, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import appToast from "@/components/common/toast";
import { getErrorMessage } from "@/services/api";
import {
  useCreateOrderMutation,
  useGetOrderByIdQuery,
  useGetOrderInventoryQuery,
  useGetOrderInventoryTypesQuery,
  useUpdateOrderMutation,
  type CreateOrderPayload,
  type InventoryItem,
  type Order,
  type OrderInventoryType,
  type OrderProject,
  type OrderStatus,
  type UpdateOrderPayload,
} from "@/services/operations/order/api";
import { useGetProjectOptionsMutation } from "@/services/operations/project/api";
import { getCompanyOptions } from "@/services/operations/company/api";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import type { User } from "@/types/user";
import {
  CUSTOM_OPTION_VALUE,
  ORDER_ITEM_MAX_QUANTITY,
  ORDER_STATUS_OPTIONS,
} from "./constants";
import type { OrderFormModalLayoutProps, OrderFormState } from "./types";
import {
  buildFormFromOrder,
  buildInitialForm,
  calculateOrderTotals,
  canSetActualDispatchDate,
  createFormItemsFromInventoryType,
  createCustomFormItem,
  createInventoryFormItem,
  filterLimitedAsyncSelectOptions,
  formatCurrencyDetailed,
  getItemUnitPrice,
  getOrderFormCompanyOptions,
  getOrderFormDateError,
  getOrderFormProjectOptions,
  normalizeOrderItemQuantity,
  getSingleSelectValue,
  getTodayInputDate,
  isFormItemValid,
  mapFormItemsToInventoryTypePayload,
  mapFormItemsToPayload,
  normalizeInventoryTypeItems,
  getSerializedQuantity,
  syncSerialNumbersWithQuantity,
  trimToUndefined,
  uploadOrderDocuments,
} from "./utils";

const EMPTY_INVENTORY_LIST: InventoryItem[] = [];
const EMPTY_INVENTORY_TYPES: OrderInventoryType[] = [];
const EMPTY_USERS: unknown[] = [];

interface ProjectSelectOption extends Option {
  company_id?: string | null;
  company_name?: string | null;
}

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1 text-xs text-red-500 dark:text-red-400">{message}</p> : null;

function OrderFormModalLayout({
  open,
  title,
  subtitle,
  submitLabel,
  isEditMode,
  form,
  onFormChange,
  onClose,
  onSubmit,
  isSubmitting,
  isUploadingAttachments,
  uploadedFiles,
  onFilesAdded,
  onRemoveUploadedFile,
  existingFiles = [],
  onRemoveExistingFile,
  inventoryList,
  inventoryTypes,
  projects,
  salesPeople,
  scopedProjectId,
  scopedCompanyId,
  initialCompanyOption,
  initialProjectOption,
}: OrderFormModalLayoutProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [remoteProjectOptions, setRemoteProjectOptions] = useState<ProjectSelectOption[]>([]);
  const [remoteCompanyOptions, setRemoteCompanyOptions] = useState<Option[]>([]);
  const { mutateAsync: getProjectOptions } = useGetProjectOptionsMutation();

  const projectIdRef = useRef(form.project_id);
  useEffect(() => {
    projectIdRef.current = form.project_id;
  }, [form.project_id]);

  const companies = useMemo(
    () => getOrderFormCompanyOptions(projects),
    [projects],
  );

  const availableProjectOptions = useMemo(
    () => getOrderFormProjectOptions(projects, form.company_id),
    [projects, form.company_id],
  );

  const availableProjectOptionsRef = useRef(availableProjectOptions);
  useEffect(() => {
    availableProjectOptionsRef.current = availableProjectOptions;
  }, [availableProjectOptions]);
  const selectedCompanyOption = useMemo(
    () =>
      remoteCompanyOptions.find((company) => company.value === form.company_id) ??
      (initialCompanyOption?.value === form.company_id ? initialCompanyOption : null) ??
      (form.company_id ? { value: form.company_id, label: form.company_id } : null) ??
      null,
    [form.company_id, remoteCompanyOptions, initialCompanyOption],
  );
  const selectedProjectOption = useMemo(
    () =>
      availableProjectOptions.find((project) => project.value === form.project_id) ??
      remoteProjectOptions.find((project) => project.value === form.project_id) ??
      (initialProjectOption?.value === form.project_id ? initialProjectOption : null) ??
      (form.project_id ? { value: form.project_id, label: form.project_id } : null) ??
      null,
    [availableProjectOptions, form.project_id, remoteProjectOptions, initialProjectOption],
  );
  const selectedProject = useMemo(
    () => projects.find((project) => project.id === form.project_id) ?? null,
    [form.project_id, projects],
  );
  const inventoryTypeOptions = useMemo(
    () =>
      inventoryTypes
        .filter((type) => type.is_active !== false)
        .map((type) => ({
          value: type.id,
          label: type.type_name,
        })),
    [inventoryTypes],
  );
  const salesPersonOptions = useMemo<Option[]>(
    () =>
      salesPeople.map((user) => ({
        value: user.id,
        label: user.fullName || user.email,
      })),
    [salesPeople],
  );
  const selectedInventoryTypeOption = useMemo(
    () =>
      inventoryTypeOptions.find((type) => type.value === form.inventory_type_id) ??
      null,
    [form.inventory_type_id, inventoryTypeOptions],
  );
  const selectedSalesPersonOption = useMemo(
    () =>
      salesPersonOptions.find((user) => user.value === form.sales_person_id) ??
      null,
    [form.sales_person_id, salesPersonOptions],
  );

  const scopedProject = useMemo(
    () => projects.find((project) => project.id === scopedProjectId),
    [projects, scopedProjectId],
  );
  const scopedCompanyName = useMemo(
    () =>
      companies.find((company) => company.value === scopedCompanyId)?.label ??
      scopedProject?.company_name ??
      "Selected Company",
    [companies, scopedCompanyId, scopedProject],
  );

  const isSerializedInventory = (value: unknown) =>
    value === true || String(value ?? "").trim().toLowerCase() === "true";
  const isTestingOrDispatchStage = (value?: string | null) => {
    const normalized = String(value ?? "").trim().toLowerCase();
    return normalized === "testing" || normalized === "dispatch";
  };

  const hasValidSerialState = (serialNumbers: string[]) => {
    const trimmedSerialNumbers = serialNumbers.map((value) => value.trim());
    const filledSerialCount = trimmedSerialNumbers.filter(Boolean).length;

    return filledSerialCount === 0 || filledSerialCount === trimmedSerialNumbers.length;
  };

  const hasValidOrderItem = (item: typeof form.items[number]) => {
    if (!isFormItemValid(item)) return false;
    if (item.isCustom) return true;
    if (!isEditMode) return true;

    const selectedInventory = inventoryList.find((inv) => inv.id === item.inventory_id);
    if (!isSerializedInventory(selectedInventory?.is_serialized)) return true;
    const requiredSerialCount = getSerializedQuantity(item.quantity);
    const serialNumbers = syncSerialNumbersWithQuantity(
      item.serial_numbers?.length ? item.serial_numbers : [item.serial_number],
      requiredSerialCount,
    );

    return (
      serialNumbers.length === requiredSerialCount &&
      hasValidSerialState(serialNumbers)
    );
  };

  const totals = calculateOrderTotals(
    form.items,
    inventoryList,
    form.cgst_percent,
    form.sgst_percent,
  );
  const hasValidItems =
    form.items.length > 0 && form.items.every(hasValidOrderItem);
  const dispatchDateError = getOrderFormDateError(form);
  const resolvedProjectId = trimToUndefined(scopedProjectId ?? form.project_id);
  const resolvedCompanyId = trimToUndefined(
    scopedCompanyId ??
      scopedProject?.company_id ??
      selectedProject?.company_id ??
      form.company_id,
  );

  const buildFieldErrors = () => {
    const errors: Record<string, string> = {};
    if (!resolvedProjectId) errors.project_id = "Project is required.";
    if (!resolvedCompanyId) errors.company_id = "Company is required.";
    if (!form.sales_person_id) errors.sales_person_id = "Sales person is required.";
    if (!trimToUndefined(form.po_number)) errors.po_number = "PO Number is required.";
    if (!trimToUndefined(form.so_code)) errors.so_code = "SO Code is required.";
    if (!trimToUndefined(form.order_date)) errors.order_date = "Order Date is required.";
    if (!Number.isFinite(form.cgst_percent)) errors.cgst_percent = "CGST is required.";
    if (form.cgst_percent < 0 || form.cgst_percent > 100) errors.cgst_percent = "CGST must be between 0 and 100.";
    if (!Number.isFinite(form.sgst_percent)) errors.sgst_percent = "SGST is required.";
    if (form.sgst_percent < 0 || form.sgst_percent > 100) errors.sgst_percent = "SGST must be between 0 and 100.";
    if (!hasValidItems) errors.items = "Please add at least one valid order item.";
    return errors;
  };

  const handleSubmitClick = () => {
    if (isSubmitting || isUploadingAttachments) return;
    const errors = buildFieldErrors();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    onSubmit();
  };

  const setFormField = <K extends keyof OrderFormState>(
    key: K,
    value: OrderFormState[K],
  ) => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
    onFormChange((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (index: number, changes: Partial<typeof form.items[number]>) => {
    onFormChange((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], ...changes };
      return { ...prev, items };
    });
  };

  const handleStatusChange = (value: OrderStatus) => {
    onFormChange((prev) => ({
      ...prev,
      status: value,
      actual_dispatch_date:
        value === "dispatch"
          ? getTodayInputDate()
          : canSetActualDispatchDate(value)
            ? prev.actual_dispatch_date
            : "",
    }));
  };

  const handleCompanyChange = (value: string) => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated.company_id;
      return updated;
    });
    onFormChange((prev) => ({
      ...prev,
      company_id: value,
    }));
  };

  const handleProjectChange = (value: string) => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated.project_id;
      return updated;
    });
    onFormChange((prev) => ({
      ...prev,
      project_id: value,
    }));
  };

  const handleInventoryTypeChange = (value: string) => {
    const selectedType =
      inventoryTypes.find((type) => type.id === value) ?? null;

    onFormChange((prev) => ({
      ...prev,
      inventory_type_id: value,
      items: value
        ? createFormItemsFromInventoryType(selectedType, inventoryList)
        : [createInventoryFormItem()],
    }));
  };

  const switchToManualItems = (
    mutateItems: (items: OrderFormState["items"]) => OrderFormState["items"],
  ) => {
    onFormChange((prev) => ({
      ...prev,
      inventory_type_id: "",
      items: mutateItems(prev.items),
    }));
  };

  const loadCompanyOptions = useCallback(
    async (inputValue: string) => {
      try {
        const response = await getCompanyOptions(inputValue);
        return response;
      } catch (error) {
        console.error("Failed to load company options", error);
        return [];
      }
    },
    [],
  );

  const loadProjectOptions = useCallback(
    async (inputValue: string) => {
      const response = await getProjectOptions({
        search: inputValue,
        limit: 10,
        company_id: form.company_id || undefined,
      });
      const remoteOptions: ProjectSelectOption[] = (response.data ?? []).map((project) => ({
        value: project.id,
        label: project.name,
        company_id: project.company_id,
        company_name: project.company_name,
      }));

      const currentProjectId = projectIdRef.current;
      // Auto-select if the company has exactly 1 project and no project is currently selected
      if (!inputValue.trim() && form.company_id && !currentProjectId) {
        const companyProjects = response.data ?? [];
        if (companyProjects.length === 1) {
          const singleProject = companyProjects[0];
          const projectOpt = {
            value: singleProject.id,
            label: singleProject.name,
            company_id: singleProject.company_id,
            company_name: singleProject.company_name,
          };
          setRemoteProjectOptions((currentOptions) => {
            const exists = currentOptions.some((option) => option.value === projectOpt.value);
            return exists ? currentOptions : [...currentOptions, projectOpt];
          });
          setTimeout(() => {
            handleProjectChange(singleProject.id);
          }, 0);
        }
      }

      if (!currentProjectId) {
        return remoteOptions;
      }

      const selectedProjectOption =
        availableProjectOptionsRef.current.find((project) => project.value === currentProjectId) ??
        remoteOptions.find((project) => project.value === currentProjectId);

      if (
        selectedProjectOption &&
        !remoteOptions.some((project) => project.value === selectedProjectOption.value)
      ) {
        return [selectedProjectOption, ...remoteOptions].slice(0, 10);
      }

      return remoteOptions;
    },
    [getProjectOptions, form.company_id],
  );

  const loadInventoryTypeOptions = useCallback(
    async (inputValue: string) =>
      filterLimitedAsyncSelectOptions(inventoryTypeOptions, inputValue),
    [inventoryTypeOptions],
  );
  const loadSalesPersonOptions = useCallback(
    async (inputValue: string) =>
      filterLimitedAsyncSelectOptions(salesPersonOptions, inputValue),
    [salesPersonOptions],
  );

  const loadStatusOptions = useCallback(
    async (inputValue: string) =>
      filterLimitedAsyncSelectOptions(ORDER_STATUS_OPTIONS, inputValue),
    [],
  );

  const isReadOnlyEditMode = isEditMode;

  const selectedStatusOption = useMemo(
    () => ORDER_STATUS_OPTIONS.find((opt) => opt.value === form.status) ?? null,
    [form.status],
  );

  const handleItemSelect = (index: number, value: string) => {
    if (form.inventory_type_id) {
      switchToManualItems((items) => {
        const nextItems = [...items];
        nextItems[index] =
          value === CUSTOM_OPTION_VALUE
            ? {
                ...nextItems[index],
                isCustom: true,
                inventory_id: "",
                custom_item_name: "",
                serial_number: "",
                serial_numbers: [],
                unit_price: 0,
              }
            : {
                ...nextItems[index],
                isCustom: false,
                inventory_id: value,
                custom_item_name: "",
                serial_number: "",
                serial_numbers: [],
                unit_price:
                  inventoryList.find((inv) => inv.id === value)?.price ?? 0,
              };
        return nextItems;
      });
      return;
    }

    if (value === CUSTOM_OPTION_VALUE) {
      updateItem(index, {
        isCustom: true,
        inventory_id: "",
        custom_item_name: "",
        serial_number: "",
        serial_numbers: [],
        unit_price: 0,
      });
      return;
    }

    const selected = inventoryList.find((inv) => inv.id === value);
    updateItem(index, {
      isCustom: false,
      inventory_id: value,
      custom_item_name: "",
      serial_number: "",
      serial_numbers: [],
      unit_price: selected?.price ?? 0,
    });
  };

  const handleQuantityChange = (index: number, raw: string) => {
    const currentItem = form.items[index];
    const selectedInventory = inventoryList.find((inv) => inv.id === currentItem.inventory_id);
    const serialized = !currentItem.isCustom && isSerializedInventory(selectedInventory?.is_serialized);
    const parsed = normalizeOrderItemQuantity(Number(raw), {
      min: 1,
      integer: true,
    });
    if (form.inventory_type_id) {
      switchToManualItems((items) => {
        const nextItems = [...items];
        nextItems[index] = {
          ...nextItems[index],
          quantity: parsed,
          serial_numbers: serialized
            ? syncSerialNumbersWithQuantity(nextItems[index].serial_numbers, parsed)
            : [],
          serial_number: serialized && parsed === 1
            ? nextItems[index].serial_numbers?.[0] ?? nextItems[index].serial_number ?? ""
            : "",
        };
        return nextItems;
      });
      return;
    }

    updateItem(index, {
      quantity: parsed,
      serial_numbers: serialized
        ? syncSerialNumbersWithQuantity(currentItem.serial_numbers, parsed)
        : [],
      serial_number:
        serialized && parsed === 1
          ? currentItem.serial_numbers?.[0] ?? currentItem.serial_number ?? ""
          : "",
    });
  };

  const handleCustomPriceChange = (index: number, raw: string) => {
    const parsed = Math.max(0, Number(raw) || 0);
    if (form.inventory_type_id) {
      switchToManualItems((items) => {
        const nextItems = [...items];
        nextItems[index] = { ...nextItems[index], unit_price: parsed };
        return nextItems;
      });
      return;
    }

    updateItem(index, { unit_price: parsed });
  };

  const handleTaxPercentChange = (
    field: "cgst_percent" | "sgst_percent",
    raw: string,
  ) => {
    const parsed = Number(raw);
    const normalized = Number.isFinite(parsed)
      ? Math.max(0, Math.min(100, parsed))
      : 0;
    setFormField(field, normalized);
  };

  const addInventoryItem = () =>
    onFormChange((prev) => ({
      ...prev,
      inventory_type_id: "",
      items: [...prev.items, createInventoryFormItem()],
    }));

  const addCustomItem = () =>
    onFormChange((prev) => ({
      ...prev,
      inventory_type_id: "",
      items: [...prev.items, createCustomFormItem()],
    }));

  const removeItem = (index: number) =>
    onFormChange((prev) => ({
      ...prev,
      inventory_type_id: "",
      items: prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length) {
      onFilesAdded(selected);
    }
    e.target.value = "";
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <aside
        className="fixed inset-y-0 right-0 z-[101] flex h-dvh w-full max-w-[min(56rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-50"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5 dark:border-neutral-dark-300">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] text-neutral-500 dark:text-neutral-dark-700">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-dark-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="hide-scrollbar flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {scopedProjectId ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
                  Project
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {scopedProject?.name ?? "Selected Project"}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-700">
                  Company
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {scopedCompanyName}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <AsyncSelect
                  label="Company"
                  placeholder="Select or search company..."
                  loadOptions={loadCompanyOptions}
                  value={selectedCompanyOption}
                  isDisabled={isReadOnlyEditMode}
                  onChange={(selected) => {
                    const selectedOption =
                      selected && !Array.isArray(selected) ? (selected as Option) : null;
                    if (selectedOption) {
                      setRemoteCompanyOptions((currentOptions) => {
                        const exists = currentOptions.some((option) => option.value === selectedOption.value);
                        return exists ? currentOptions : [...currentOptions, selectedOption];
                      });
                    }
                    handleProjectChange("");
                    handleCompanyChange(getSingleSelectValue(selected));
                  }}
                  star
                />
                <FieldError message={fieldErrors.company_id} />
              </div>
              <div>
                <AsyncSelect
                  key={`order-form-project-${form.company_id || "all"}`}
                  label="Project"
                  placeholder="Select or search project..."
                  loadOptions={loadProjectOptions}
                  value={selectedProjectOption}
                  isDisabled={isReadOnlyEditMode}
                  onChange={(selected) => {
                    const selectedOption =
                      selected && !Array.isArray(selected) ? (selected as ProjectSelectOption) : null;
                    if (selectedOption) {
                      setRemoteProjectOptions((currentOptions) => {
                        const exists = currentOptions.some((option) => option.value === selectedOption.value);
                        return exists ? currentOptions : [...currentOptions, selectedOption];
                      });
                      if (selectedOption.company_id) {
                        const companyOpt = {
                          value: selectedOption.company_id,
                          label: selectedOption.company_name || selectedOption.company_id,
                        };
                        setRemoteCompanyOptions((currentOptions) => {
                          const exists = currentOptions.some((option) => option.value === companyOpt.value);
                          return exists ? currentOptions : [...currentOptions, companyOpt];
                        });
                        handleCompanyChange(selectedOption.company_id);
                      }
                    }
                    handleProjectChange(getSingleSelectValue(selected));
                  }}
                  star
                />
                <FieldError message={fieldErrors.project_id} />
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <AsyncSelect
                label="Sales Person"
                placeholder="Select sales person..."
                loadOptions={loadSalesPersonOptions}
                value={selectedSalesPersonOption}
                isDisabled={isReadOnlyEditMode}
                onChange={(selected) => {
                  setFormField("sales_person_id", getSingleSelectValue(selected));
                }}
                star
              />
              <FieldError message={fieldErrors.sales_person_id} />
            </div>
            <AsyncSelect
              label="Inventory Type"
              placeholder="Select inventory type..."
              loadOptions={loadInventoryTypeOptions}
              value={selectedInventoryTypeOption}
              isClearable
              isDisabled={isReadOnlyEditMode}
              onChange={(selected) => {
                handleInventoryTypeChange(getSingleSelectValue(selected));
              }}
            />
            <div>
              <Input
                label="PO Number"
                placeholder="e.g. PO-1001"
                className="h-11 rounded-xl text-sm"
                value={form.po_number}
                readOnly={isReadOnlyEditMode}
                onChange={(e) => setFormField("po_number", e.target.value)}
                star
              />
              <FieldError message={fieldErrors.po_number} />
            </div>
            <div>
              <Input
                label="SO Code"
                placeholder="e.g. SO-0021"
                className="h-11 rounded-xl text-sm"
                value={form.so_code}
                readOnly={isReadOnlyEditMode}
                onChange={(e) => setFormField("so_code", e.target.value)}
                star
              />
              <FieldError message={fieldErrors.so_code} />
            </div>
            <Input
              label="Docket Number"
              placeholder="e.g. DKT-9002"
              className="h-11 rounded-xl text-sm"
              value={form.docket_number}
              readOnly={isReadOnlyEditMode}
              onChange={(e) => setFormField("docket_number", e.target.value)}
            />
            <AsyncSelect
              label="Status"
              placeholder="Select status..."
              loadOptions={loadStatusOptions}
              value={selectedStatusOption}
              isClearable={false}
              onChange={(selected) => {
                handleStatusChange(getSingleSelectValue(selected) as OrderStatus);
              }}
            />
            <div>
              <Input
                label="Order Date"
                type="date"
                className="h-11 rounded-xl text-sm"
                value={form.order_date}
                readOnly={isReadOnlyEditMode}
                onChange={(e) => setFormField("order_date", e.target.value)}
                star
              />
              <FieldError message={fieldErrors.order_date} />
            </div>
            <Input
              label="Expected Dispatch Date"
              type="date"
              className="h-11 rounded-xl text-sm"
              value={form.expected_dispatch_date}
              
              onChange={(e) =>
                setFormField("expected_dispatch_date", e.target.value)
              }
            />
            <Input
              label="Actual Dispatch Date"
              type="date"
              disabled={isReadOnlyEditMode || !canSetActualDispatchDate(form.status) || form.status === "dispatch"}
              readOnly={isReadOnlyEditMode || form.status === "dispatch"}
              className="h-11 rounded-xl text-sm"
              value={form.actual_dispatch_date}
              onChange={(e) =>
                setFormField("actual_dispatch_date", e.target.value)
              }
            />
            <div>
              <Input
                label="CGST %"
                type="number"
                min={0}
                max={100}
                step={0.25}
                className="h-11 rounded-xl text-sm"
                value={form.cgst_percent}
                readOnly={isReadOnlyEditMode}
                onChange={(e) =>
                  handleTaxPercentChange("cgst_percent", e.target.value)
                }
                star
              />
              <FieldError message={fieldErrors.cgst_percent} />
            </div>
            <div>
              <Input
                label="SGST %"
                type="number"
                min={0}
                max={100}
                step={0.25}
                className="h-11 rounded-xl text-sm"
                value={form.sgst_percent}
                readOnly={isReadOnlyEditMode}
                onChange={(e) =>
                  handleTaxPercentChange("sgst_percent", e.target.value)
                }
                star
              />
              <FieldError message={fieldErrors.sgst_percent} />
            </div>
          </div>

          {dispatchDateError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
              {dispatchDateError}
            </div>
          ) : null}

          {existingFiles.length > 0 ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-dark-900">
                Existing Attachments
              </label>
              <div className="space-y-1.5">
                {existingFiles.map((file) => (
                  <div
                    key={file}
                    className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate text-sm text-neutral-700 dark:text-neutral-dark-900">
                        {file.split("/").pop()}
                      </span>
                    </div>
                    {onRemoveExistingFile ? (
                      <button
                        type="button"
                        onClick={() => onRemoveExistingFile(file)}
                        className="rounded-lg p-1 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-800 dark:text-neutral-dark-900">
              Attachments
            </label>
            <div
              className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 px-4 py-4 transition-colors hover:border-brand-400 hover:bg-brand-50/40 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="h-5 w-5 text-neutral-400" />
              <span className="text-sm text-neutral-500 dark:text-neutral-dark-700">
                Click to attach files{" "}
                <span className="text-xs text-neutral-400">
                  (PDF, images, docs)
                </span>
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xlsx"
              className="hidden"
              onChange={handleFileChange}
            />
            {uploadedFiles.length > 0 ? (
              <div className="space-y-1.5">
                {uploadedFiles.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate text-sm text-neutral-700 dark:text-neutral-dark-900">
                        {file.name}
                      </span>
                      <span className="shrink-0 text-xs text-neutral-400">
                        {(file.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveUploadedFile(index)}
                      className="rounded-lg p-1 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {isUploadingAttachments ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-dark-500">
                Uploading attachments to AWS...
              </p>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  Order Items <sup className="text-red-500">*</sup>
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-dark-700">
                  {form.inventory_type_id
                    ? "Items are preloaded from the selected inventory type. Editing rows switches back to manual item mode."
                    : "Mix inventory and custom lines in the same order"}
                </p>
                {fieldErrors.items && <FieldError message={fieldErrors.items} />}
              </div>
              <div className="flex gap-2">
                {!isReadOnlyEditMode ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addInventoryItem}
                      className="gap-1.5 rounded-xl"
                    >
                      <Plus className="h-3.5 w-3.5" /> Inventory Item
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addCustomItem}
                      className="gap-1.5 rounded-xl"
                    >
                      <Plus className="h-3.5 w-3.5" /> Custom Item
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-[1.5fr_85px_120px_minmax(140px,1fr)_36px] gap-2 px-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                <span>Item</span>
                <span className="text-center">Qty</span>
                <span className="text-right">Unit Price</span>
                <span className="text-right">Subtotal</span>
                <span />
              </div>

              {form.items.map((item, index) => {
                const selectedType = form.inventory_type_id
                  ? inventoryTypes.find((type) => type.id === form.inventory_type_id)
                  : null;
                const allowedInventoryIds = new Set(
                  normalizeInventoryTypeItems(selectedType?.items ?? []).map(
                    (typeItem) => typeItem.inventory_id,
                  ),
                );
                const itemOptions =
                  form.inventory_type_id && allowedInventoryIds.size > 0
                    ? inventoryList.filter((inventory) =>
                        allowedInventoryIds.has(inventory.id),
                      )
                    : inventoryList;
                const selectedInventoryIds = new Set(
                  form.items
                    .filter(
                      (formItem, formItemIndex) =>
                        formItemIndex !== index &&
                        !formItem.isCustom &&
                        Boolean(formItem.inventory_id),
                    )
                    .map((formItem) => formItem.inventory_id),
                );
                const availableItemOptions = itemOptions.filter(
                  (inventory) =>
                    inventory.id === item.inventory_id ||
                    !selectedInventoryIds.has(inventory.id),
                );
                const selected = item.isCustom
                  ? undefined
                  : itemOptions.find((inv) => inv.id === item.inventory_id) ??
                    inventoryList.find((inv) => inv.id === item.inventory_id);
                const shouldShowSerialField =
                  isEditMode &&
                  !item.isCustom &&
                  Boolean(item.inventory_id) &&
                  (
                    isSerializedInventory(selected?.is_serialized) ||
                    isTestingOrDispatchStage(selectedProject?.stage_name)
                  );
                const serialInputCount = shouldShowSerialField
                  ? getSerializedQuantity(item.quantity)
                  : 0;
                const serialNumbers = shouldShowSerialField
                  ? syncSerialNumbersWithQuantity(item.serial_numbers, serialInputCount)
                  : [];
                const unitPrice = getItemUnitPrice(item, inventoryList);
                const subtotal = unitPrice * item.quantity;
                const showSubtotal =
                  item.isCustom || Boolean(item.inventory_id);

                return (
                  <div key={index} className="space-y-4">
                    <div className="grid grid-cols-[1.5fr_85px_120px_minmax(140px,1fr)_36px] items-center gap-2">
                      <div className="space-y-1">
                        <AsyncSelect
                          placeholder="Select item..."
                          loadOptions={(inputValue) => {
                            const optionList: Option[] = [
                              {
                                value: CUSTOM_OPTION_VALUE,
                                label: "Custom item",
                              },
                              ...availableItemOptions.map((inventory) => ({
                                value: inventory.id,
                                label: `${inventory.name} — ${inventory.category} (₹${inventory.price.toLocaleString(
                                  "en-IN",
                                )})`,
                              })),
                            ];

                            return Promise.resolve(
                              filterLimitedAsyncSelectOptions(optionList, inputValue),
                            );
                          }}
                          value={
                            item.isCustom
                              ? {
                                  value: CUSTOM_OPTION_VALUE,
                                  label: "Custom item",
                                }
                              : availableItemOptions
                                  .map((inventory) => ({
                                    value: inventory.id,
                                    label: `${inventory.name} — ${inventory.category} (₹${inventory.price.toLocaleString(
                                      "en-IN",
                                    )})`,
                                  }))
                                  .find((option) => option.value === item.inventory_id) ?? null
                          }
                          isClearable
                          isDisabled={isReadOnlyEditMode}
                          onChange={(selected) => {
                            handleItemSelect(index, getSingleSelectValue(selected));
                          }}
                          className="[&_.react-select__control]:min-h-10"
                        />

                        {item.isCustom ? (
                          <Input
                            placeholder="Custom item name"
                            className="h-10 rounded-xl text-sm"
                            value={item.custom_item_name}
                            readOnly={isReadOnlyEditMode}
                            onChange={(e) =>
                              updateItem(index, {
                                custom_item_name: e.target.value,
                              })
                            }
                          />
                        ) : null}
                      </div>

                      <input
                        type="number"
                        min={1}
                        max={ORDER_ITEM_MAX_QUANTITY}
                        step={1}
                        className="input h-10 rounded-xl text-center text-sm"
                        value={item.quantity}
                        readOnly={isReadOnlyEditMode}
                        onChange={(e) =>
                          handleQuantityChange(index, e.target.value)
                        }
                      />

                      <div className="flex h-10 items-center justify-end ">
                        {item.isCustom ? (
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            placeholder="0"
                            className="h-10 w-full rounded-xl text-right text-sm"
                            value={item.unit_price === 0 ? "" : item.unit_price}
                            readOnly={isReadOnlyEditMode}
                            onChange={(e) =>
                              handleCustomPriceChange(index, e.target.value)
                            }
                          />
                        ) : (
                          <span className="whitespace-nowrap text-sm font-semibold text-neutral-800 dark:text-neutral-dark-950">
                            {item.inventory_id ? (
                              formatCurrencyDetailed(unitPrice)
                            ) : (
                              <span className="text-xs font-normal text-neutral-400">
                                —
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex h-10 min-w-0 items-center justify-end rounded-xl border border-neutral-200 bg-neutral-50 px-3 dark:border-neutral-dark-300 dark:bg-neutral-dark-200">
                        <span className="block truncate text-right text-sm font-semibold text-neutral-800 dark:text-neutral-dark-950">
                          {showSubtotal ? (
                            formatCurrencyDetailed(subtotal)
                          ) : (
                            <span className="text-xs font-normal text-neutral-400">
                              —
                            </span>
                          )}
                        </span>
                      </div>

                      {!isReadOnlyEditMode && form.items.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-red-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <div className="h-9 w-9" />
                      )}
                    </div>

                    {shouldShowSerialField ? (
                      <div className="space-y-4 pl-1">
                        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">
                          Serial Numbers
                        </p>
                        <div className="grid gap-2 md:grid-cols-2">
                          {serialNumbers.map((serialNumber, serialIndex) => (
                            <Input
                              key={`${index}-serial-${serialIndex}`}
                              label={`Serial Number ${serialIndex + 1}`}
                              placeholder={`Enter serial number ${serialIndex + 1}`}
                              className="h-10 rounded-xl text-sm"
                              value={serialNumber}
                              onChange={(e) => {
                                const nextSerialNumbers = [...serialNumbers];
                                nextSerialNumbers[serialIndex] = e.target.value;
                                updateItem(index, {
                                  serial_numbers: nextSerialNumbers,
                                  serial_number: nextSerialNumbers[0] ?? "",
                                });
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {!item.isCustom && selected ? (
                      <div className="ml-1 flex items-center gap-2 px-1">
                        <Package className="h-3 w-3 shrink-0 text-neutral-400" />
                        <span className="text-[11px] text-neutral-500">
                          {selected.company_name} · {selected.model_number} ·
                          Stock: {selected.stock} {selected.uom ?? "NOS"} · ₹
                          {selected.price.toLocaleString("en-IN")} each
                        </span>
                      </div>
                    ) : null}

                    {form.inventory_type_id ? (
                      <p className="ml-1 px-1 text-[11px] text-neutral-500">
                        This row came from the selected inventory type. Editing it will switch this order back to manual item selection.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <div className="flex items-center justify-between text-sm text-neutral-500">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {formatCurrencyDetailed(totals.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-neutral-500">
                <span>CGST {form.cgst_percent}%</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {formatCurrencyDetailed(totals.cgstAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-neutral-500">
                <span>SGST {form.sgst_percent}%</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-dark-950">
                  {formatCurrencyDetailed(totals.sgstAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-base font-semibold text-neutral-900 dark:border-neutral-dark-300 dark:text-neutral-dark-950">
                <span>Total</span>
                <span>{formatCurrencyDetailed(totals.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-dark-300">
          <Button
            type="button"
            variant="secondary"
            className="h-11 rounded-xl px-12"
            onClick={onClose}
            disabled={isSubmitting || isUploadingAttachments}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="btn-primary h-11 rounded-xl px-12 text-white"
            disabled={isSubmitting || isUploadingAttachments}
            loading={isSubmitting || isUploadingAttachments}
            onClick={handleSubmitClick}
          >
            {submitLabel}
          </Button>
        </div>
      </aside>
    </>
  );
}

export function CreateOrderModal({
  open,
  onClose,
  projectId,
  companyId,
  projects,
}: {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  companyId?: string | null;
  projects: OrderProject[];
}) {
  const [form, setForm] = useState<OrderFormState>(() =>
    buildInitialForm({
      project_id: projectId ?? "",
      company_id: companyId ?? "",
    }),
  );
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  const queryClient = useQueryClient();
  const createMutation = useCreateOrderMutation();
  const { data: inventoryData } = useGetOrderInventoryQuery(undefined, open);
  const { data: inventoryTypesData } = useGetOrderInventoryTypesQuery(open);
  const { data: usersData } = useGetUsersQuery({ limit: 100 ,department:"sales"});

  const inventoryList: InventoryItem[] = inventoryData?.data ?? [];
  const inventoryTypes: OrderInventoryType[] = inventoryTypesData?.data ?? [];
  const salesPeople = usersData?.data ?? [];

  useEffect(() => {
    if (!open) return;
    setForm(
      buildInitialForm({
        project_id: projectId ?? "",
        company_id: companyId ?? "",
      }),
    );
    setUploadedFiles([]);
    setIsUploadingAttachments(false);
  }, [open, projectId, companyId]);

  const handleClose = () => {
    setForm(
      buildInitialForm({
        project_id: projectId ?? "",
        company_id: companyId ?? "",
      }),
    );
    setUploadedFiles([]);
    setIsUploadingAttachments(false);
    onClose();
  };

  const handleAttachmentUpload = async (orderId: string, resolvedProjectId?: string) => {
    if (!uploadedFiles.length) return;

    setIsUploadingAttachments(true);
    try {
      await uploadOrderDocuments({
        files: uploadedFiles,
        orderId,
        projectId: resolvedProjectId ?? projectId,
      });
      appToast.success("Attachments uploaded", "PO files are now secured in AWS.");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    } catch (error) {
      appToast.error("Failed to upload attachments", getErrorMessage(error));
    } finally {
      setIsUploadingAttachments(false);
    }
  };

  const handleSubmit = async () => {
    const resolvedProjectId = trimToUndefined(projectId || form.project_id);
    const resolvedProject = projects.find(
      (project) => project.id === resolvedProjectId,
    );
    const normalizedSoCode = trimToUndefined(form.so_code);
    const normalizedOrderDate = trimToUndefined(form.order_date);
    const resolvedCompanyId = trimToUndefined(
      companyId ||
      resolvedProject?.company_id ||
      form.company_id,
    );

    const payload: CreateOrderPayload = {
      company_id: resolvedCompanyId ?? "",
      project_id: resolvedProjectId ?? "",
      sales_person_id: form.sales_person_id,
      inventory_type_id: trimToUndefined(form.inventory_type_id),
      po_number: trimToUndefined(form.po_number),
      so_code: normalizedSoCode ?? "",
      docket_number: trimToUndefined(form.docket_number),
      status: form.status,
      order_date: normalizedOrderDate ?? "",
      expected_dispatch_date: trimToUndefined(form.expected_dispatch_date),
      actual_dispatch_date: trimToUndefined(form.actual_dispatch_date),
      inventory_type_items: form.inventory_type_id
        ? mapFormItemsToInventoryTypePayload(form.items)
        : undefined,
      cgst_percent: form.cgst_percent,
      sgst_percent: form.sgst_percent,
      items: form.inventory_type_id ? [] : mapFormItemsToPayload(form.items),
    };

    try {
      const result = (await createMutation.mutateAsync({
        ...payload,
        projectId: projectId || undefined,
      })) as { data?: Order };
      const orderId = result?.data?.id;

      if (orderId) {
        await handleAttachmentUpload(orderId, resolvedProjectId);
      }

      handleClose();
    } catch {
      // Mutation toast handles errors
    }
  };

  const initialProjectOption = useMemo(() => {
    if (!projectId) return null;
    const match = projects.find((p) => p.id === projectId);
    return match ? { value: match.id, label: match.name } : { value: projectId, label: projectId };
  }, [projectId, projects]);

  const initialCompanyOption = useMemo(() => {
    if (companyId) {
      const match = projects.find((p) => p.company_id === companyId);
      return { value: companyId, label: match?.company_name ?? companyId };
    }
    const match = projects.find((p) => p.id === projectId);
    return match?.company_id && match?.company_name
      ? { value: match.company_id, label: match.company_name }
      : null;
  }, [companyId, projectId, projects]);

  return (
    <OrderFormModalLayout
      open={open}
      title="Create Order"
      subtitle="Create an order using the backend-supported fields and inventory lines."
      submitLabel="Create Order"
      isEditMode={false}
      form={form}
      onFormChange={setForm}
      onClose={handleClose}
      onSubmit={handleSubmit}
      isSubmitting={createMutation.isPending}
      isUploadingAttachments={isUploadingAttachments}
      uploadedFiles={uploadedFiles}
      onFilesAdded={(files) =>
        setUploadedFiles((prev) => [...prev, ...files])
      }
      onRemoveUploadedFile={(index) =>
        setUploadedFiles((prev) => prev.filter((_, fileIndex) => fileIndex !== index))
      }
      inventoryList={inventoryList}
      inventoryTypes={inventoryTypes}
      projects={projects}
      salesPeople={salesPeople}
      scopedProjectId={projectId}
      scopedCompanyId={companyId}
      initialCompanyOption={initialCompanyOption}
      initialProjectOption={initialProjectOption}
    />
  );
}

export function EditOrderModal({
  open,
  orderId,
  onClose,
  projectId,
  companyId,
  projects,
}: {
  open: boolean;
  orderId?: string | null;
  onClose: () => void;
  projectId?: string;
  companyId?: string | null;
  projects: OrderProject[];
}) {
  const [form, setForm] = useState<OrderFormState | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [removedFiles, setRemovedFiles] = useState<string[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  const queryClient = useQueryClient();
  const updateMutation = useUpdateOrderMutation();
  const { data: inventoryData } = useGetOrderInventoryQuery(undefined, open);
  const { data: inventoryTypesData } = useGetOrderInventoryTypesQuery(open);
  const { data: usersData } = useGetUsersQuery({ limit: 100});
  const { data: orderData, isLoading: isOrderLoading } = useGetOrderByIdQuery(
    open ? orderId ?? undefined : undefined,
    open,
  );

  const order = useMemo(() => orderData?.data as Order | undefined, [orderData?.data]);

  const initialCompanyOption = useMemo(() => {
    if (order?.company_id && order?.company_name) {
      return { value: order.company_id, label: order.company_name };
    }
    return null;
  }, [order]);

  const initialProjectOption = useMemo(() => {
    if (order?.project_id && order?.project_name) {
      return { value: order.project_id, label: order.project_name };
    }
    return null;
  }, [order]);
  const inventoryList = useMemo<InventoryItem[]>(
    () => inventoryData?.data ?? EMPTY_INVENTORY_LIST,
    [inventoryData?.data],
  );
  const inventoryTypes = useMemo<OrderInventoryType[]>(
    () => inventoryTypesData?.data ?? EMPTY_INVENTORY_TYPES,
    [inventoryTypesData?.data],
  );
  const salesPeople = useMemo<User[]>(
    () => (usersData?.data ?? EMPTY_USERS) as User[],
    [usersData?.data],
  );

  useEffect(() => {
    if (!open || !order) {
      setForm(null);
      setUploadedFiles([]);
      setRemovedFiles([]);
      setIsUploadingAttachments(false);
      return;
    }

    const selectedInventoryType = order.inventory_type_id
      ? inventoryTypes.find((type) => type.id === order.inventory_type_id) ?? null
      : null;

    setForm(buildFormFromOrder(order, selectedInventoryType, inventoryList));
    setUploadedFiles([]);
    setRemovedFiles([]);
    setIsUploadingAttachments(false);
  }, [open, order, inventoryTypes, inventoryList]);

  const existingFiles = (order?.files ?? []).filter(
    (file) => !removedFiles.includes(file),
  );

  const handleClose = () => {
    setForm(null);
    setUploadedFiles([]);
    setRemovedFiles([]);
    setIsUploadingAttachments(false);
    onClose();
  };

  const handleAttachmentUpload = async () => {
    if (!order || !uploadedFiles.length) return;

    setIsUploadingAttachments(true);
    try {
      await uploadOrderDocuments({
        files: uploadedFiles,
        orderId: order.id,
        projectId: order.project_id ?? projectId,
      });
      appToast.success("Attachments uploaded", "PO files are now secured in AWS.");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    } catch (error) {
      appToast.error("Failed to upload attachments", getErrorMessage(error));
    } finally {
      setIsUploadingAttachments(false);
    }
  };

  const updateForm: Dispatch<SetStateAction<OrderFormState>> = (value) => {
    setForm((prev) => {
      const base =
        prev ??
        buildInitialForm({
          project_id: projectId ?? order?.project_id ?? "",
          company_id: companyId ?? order?.company_id ?? "",
        });

      return typeof value === "function"
        ? (value as (previousState: OrderFormState) => OrderFormState)(base)
        : value;
    });
  };

  const handleSubmit = async () => {
    if (!order || !form) return;

    const scopedResolvedProjectId = trimToUndefined(projectId || form.project_id);
    const resolvedProject = projects.find(
      (project) => project.id === scopedResolvedProjectId,
    );
    const normalizedSoCode = trimToUndefined(form.so_code);
    const normalizedOrderDate = trimToUndefined(form.order_date);
    const resolvedCompanyId = trimToUndefined(
      companyId ||
      resolvedProject?.company_id ||
      form.company_id,
    );

    const payload: UpdateOrderPayload = {
      company_id: resolvedCompanyId ?? "",
      project_id: scopedResolvedProjectId ?? "",
      sales_person_id: form.sales_person_id,
      inventory_type_id: trimToUndefined(form.inventory_type_id) ?? null,
      po_number: trimToUndefined(form.po_number) ?? null,
      so_code: normalizedSoCode ?? "",
      docket_number: trimToUndefined(form.docket_number) ?? null,
      status: form.status,
      order_date: normalizedOrderDate ?? "",
      expected_dispatch_date:
        trimToUndefined(form.expected_dispatch_date) ?? null,
      actual_dispatch_date:
        trimToUndefined(form.actual_dispatch_date) ?? null,
      inventory_type_items: form.inventory_type_id
        ? mapFormItemsToInventoryTypePayload(form.items)
        : undefined,
      cgst_percent: form.cgst_percent,
      sgst_percent: form.sgst_percent,
      items: form.inventory_type_id ? [] : mapFormItemsToPayload(form.items),
      files: existingFiles,
    };

    try {
      await updateMutation.mutateAsync({ id: order.id, payload });
      await handleAttachmentUpload();
      handleClose();
    } catch {
      // Mutation toast handles errors
    }
  };

  if (!open) return null;

  if (isOrderLoading || !form || !order) {
    return (
      <>
        <div
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
          onClick={handleClose}
          aria-hidden
        />
        <aside
          className="fixed inset-y-0 right-0 z-[101] flex h-dvh w-full max-w-[min(32rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-50"
          role="dialog"
          aria-modal="true"
          aria-label="Loading Order"
        >
          <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5 dark:border-neutral-dark-300">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-dark-950">
                Loading Order
              </h2>
              <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-dark-700">
                Fetching the latest order details from the backend.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-dark-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 px-6 py-5">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 dark:text-neutral-dark-700">
              Fetching the latest order details from the backend.
            </div>
          </div>
        </aside>
      </>
    );
  }

  return (
    <OrderFormModalLayout
      open={open}
      title="Edit Order"
      subtitle="Update the order fields and keep line items in sync with backend validation."
      submitLabel="Save Changes"
      isEditMode={true}
      form={form}
      onFormChange={updateForm}
      onClose={handleClose}
      onSubmit={handleSubmit}
      isSubmitting={updateMutation.isPending}
      isUploadingAttachments={isUploadingAttachments}
      uploadedFiles={uploadedFiles}
      onFilesAdded={(files) =>
        setUploadedFiles((prev) => [...prev, ...files])
      }
      onRemoveUploadedFile={(index) =>
        setUploadedFiles((prev) => prev.filter((_, fileIndex) => fileIndex !== index))
      }
      existingFiles={existingFiles}
      onRemoveExistingFile={(file) =>
        setRemovedFiles((prev) => [...prev, file])
      }
      inventoryList={inventoryList}
      inventoryTypes={inventoryTypes}
      projects={projects}
      salesPeople={salesPeople}
      scopedProjectId={projectId}
      scopedCompanyId={companyId}
      initialCompanyOption={initialCompanyOption}
      initialProjectOption={initialProjectOption}
    />
  );
}
