import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useWindowSize } from "usehooks-ts";
import { Columns2, Filter, LayoutGrid, List, Plus, Save, Trash2 } from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import SidePanel from "@/components/common/SidePanel";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import appToast from "@/components/common/toast";
import CommonDataView from "@/components/core/table/CommonDataView";
import { useAppSelector } from "@/store/hooks";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import { type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";
import { useGridTheme } from "@/store/useGridTheme";
import {
  TESTING_DEVICE_STATUSES,
  getProjectById,
  loadProjectOptions,
  loadUserOptions,
  useBulkDeleteTestingDevicesMutation,
  useCreateTestingDeviceMutation,
  useGetTestingDeviceByIdQuery,
  useGetTestingDevicesQuery,
  useUpdateTestingDeviceMutation,
  type RawTestingDevice,
} from "@/services/operations/testingDevice/api";
import { getTestingDeviceColumns, type TestingDeviceRow } from "./testingDeviceColumns";
import {
  canCreateTestingDevice,
  canDeleteTestingDevice,
  canUpdateTestingDevice,
} from "./permissions";
import { formatTestingStatusLabel } from "./statusUi";

type EditForm = {
  project: Option | null;
  projectEpc: string;
  typeOption: Option | null;
  customType: string;
  deviceOption: Option | null;
  customDevice: string;
  rsNoOption: Option | null;
  customRsNo: string;
  serial_number: string;
  imei_number: string;
  mac_no: string;
  router_no: string;
  sim_number: string;
  statusOption: Option | null;
  testedByOption: Option | null;
};

type TestingDeviceProjectContext = {
  projectId: string;
  projectName?: string | null;
  projectEpc?: string | null;
};

type TestingDeviceProps = {
  projectContext?: TestingDeviceProjectContext;
  embedded?: boolean;
};

const DEVICE_OPTIONS: Option[] = [
  { value: "DCU-1", label: "DCU-1" },
  { value: "DCU-2", label: "DCU-2" },
  { value: "SUBSTATION", label: "SUBSTATION" },
  { value: "other", label: "Other" },
];

const RS_NO_OPTIONS: Option[] = [
  { value: "RS485", label: "RS485" },
  { value: "RS232", label: "RS232" },
  { value: "other", label: "Other" },
];

const TYPE_OPTIONS: Option[] = [
  { value: "Type-1", label: "TYPE-1" },
  { value: "Type-2", label: "TYPE-2" },
  { value: "Type-3", label: "TYPE-3" },
  { value: "other", label: "Other" },
];

function resolveOption(value: string | null, options: Option[]): Option | null {
  if (!value) return null;
  return options.find((o) => o.value === value) ?? { value: "other", label: "Other" };
}

function makeFormFromItem(item: RawTestingDevice): EditForm {
  const deviceOpt = resolveOption(item.device, DEVICE_OPTIONS);
  const rsOpt = resolveOption(item.rs_no, RS_NO_OPTIONS);
  const typeOpt = resolveOption(item.type, TYPE_OPTIONS);
  return {
    project: item.project_id ? { value: item.project_id, label: item.project_name || item.project_id } : null,
    projectEpc: item.epc || "",
    typeOption: typeOpt,
    customType: typeOpt?.value === "other" ? (item.type || "") : "",
    deviceOption: deviceOpt,
    customDevice: deviceOpt?.value === "other" ? (item.device || "") : "",
    rsNoOption: rsOpt,
    customRsNo: rsOpt?.value === "other" ? (item.rs_no || "") : "",
    serial_number: item.serial_number || "",
    imei_number: item.imei_number || "",
    mac_no: item.mac_no || "",
    router_no: item.router_no || "",
    sim_number: item.sim_number || "",
    statusOption: item.status ? { value: item.status, label: formatTestingStatusLabel(item.status) } : null,
    testedByOption: item.tested_by ? { value: item.tested_by, label: item.tested_by_name || item.tested_by } : null,
  };
}

const emptyEditForm: EditForm = {
  project: null,
  projectEpc: "",
  typeOption: null,
  customType: "",
  deviceOption: null,
  customDevice: "",
  rsNoOption: null,
  customRsNo: "",
  serial_number: "",
  imei_number: "",
  mac_no: "",
  router_no: "",
  sim_number: "",
  statusOption: null,
  testedByOption: null,
};

function TestingDevice({ projectContext, embedded = false }: TestingDeviceProps) {
  const { width } = useWindowSize();
  const isMobile = width > 0 && width < 768;
  const { gridTheme, gridOptions } = useGridTheme();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const isProjectScoped = Boolean(projectContext?.projectId);
  const tableEntityKey = isProjectScoped
    ? `testing-devices-project-${projectContext?.projectId ?? "unknown"}`
    : "testing-devices";
  const viewStorageKey = `${tableEntityKey}-view`;
  const scopedProjectOption = useMemo<Option | null>(
    () =>
      projectContext?.projectId
        ? {
            value: projectContext.projectId,
            label: projectContext.projectName?.trim() || projectContext.projectId,
          }
        : null,
    [projectContext?.projectId, projectContext?.projectName],
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(isProjectScoped ? 6 : 50);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedView, setSelectedView] = useState<"table" | "cards">(() => {
    if (typeof window === "undefined") return "table";
    return window.localStorage.getItem(viewStorageKey) === "cards" ? "cards" : "table";
  });
  const [filters, setFilters] = useState<FilterValues>({});

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const { data: editingDeviceData, isFetching: isEditingDeviceFetching } = useGetTestingDeviceByIdQuery(
    editingDeviceId ?? undefined,
  );
  const editingDevice = (editingDeviceData?.data ?? null) as RawTestingDevice | null;
  const updateMutation = useUpdateTestingDeviceMutation();
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm);
  const [editFormSubmitted, setEditFormSubmitted] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [filterPanelOpenRequested, setFilterPanelOpenRequested] = useState(false);
  const [columnPanelOpenRequested, setColumnPanelOpenRequested] = useState(false);
  const filterPanelRef = useRef<{ openPanel: () => void }>(null);
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);

  type DeviceDraft = {
    deviceOption: Option | null;
    customDevice: string;
    rsNoOption: Option | null;
    customRsNo: string;
    serial_number: string;
    imei_number: string;
    mac_no: string;
    router_no: string;
    sim_number: string;
    statusOption: Option | null;
  };

  const makeEmptyDeviceDraft = useCallback(
    (): DeviceDraft => ({
      deviceOption: null,
      customDevice: "",
      rsNoOption: null,
      customRsNo: "",
      serial_number: "",
      imei_number: "",
      mac_no: "",
      router_no: "",
      sim_number: "",
      statusOption: { value: "in_production", label: formatTestingStatusLabel("in_production") },
    }),
    [],
  );

  const makeInitialCreateForm = useCallback(
    () => ({
      project: scopedProjectOption,
      projectEpc: projectContext?.projectEpc ?? "",
      typeOption: null as Option | null,
      customType: "",
      devices: [makeEmptyDeviceDraft()] as DeviceDraft[],
    }),
    [projectContext?.projectEpc, scopedProjectOption, makeEmptyDeviceDraft],
  );

  const [createForm, setCreateForm] = useState(makeInitialCreateForm);
  const effectiveSelectedView: "table" | "cards" = isProjectScoped ? "cards" : selectedView;

  useEffect(() => {
    if (!isProjectScoped) return;
    setCreateForm(makeInitialCreateForm());
  }, [isProjectScoped, makeInitialCreateForm]);

  useEffect(() => {
    if (!filterPanelOpenRequested) return;
    filterPanelRef.current?.openPanel();
    setFilterPanelOpenRequested(false);
  }, [filterPanelOpenRequested]);

  useEffect(() => {
    if (!columnPanelOpenRequested) return;
    columnPanelRef.current?.openPanel();
    setColumnPanelOpenRequested(false);
  }, [columnPanelOpenRequested]);

  useEffect(() => {
    window.localStorage.setItem(viewStorageKey, selectedView);
  }, [selectedView, viewStorageKey]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => window.clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useGetTestingDevicesQuery({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    project_id: isProjectScoped ? projectContext?.projectId : undefined,
    project_name:
      !isProjectScoped && filters.project_name?.trim()
        ? filters.project_name.trim()
        : undefined,
    status: filters.status?.trim() ? filters.status.trim() : undefined,
    tested_by: filters.tested_by?.trim() ? filters.tested_by.trim() : undefined,
    created_from: filters.created_from?.trim() ? filters.created_from.trim() : undefined,
    created_to: filters.created_to?.trim() ? filters.created_to.trim() : undefined,
    updated_from: filters.updated_from?.trim() ? filters.updated_from.trim() : undefined,
    updated_to: filters.updated_to?.trim() ? filters.updated_to.trim() : undefined,
    sortBy: "created_at",
    sortOrder: "desc",
  });

  const rows = useMemo((): TestingDeviceRow[] => {
    const items: RawTestingDevice[] = Array.isArray(data?.data) ? data?.data ?? [] : [];
    return items.map((d) => ({
      id: d.id,
      projectName: d.project_name || "—",
      projectId: d.project_id || "",
      epc: d.epc || "—",
      type: d.type || "—",
      device: d.device || "—",
      rsNo: d.rs_no || "—",
      serialNumber: d.serial_number || "—",
      imeiNumber: d.imei_number || "—",
      macNo: d.mac_no || "—",
      routerNo: d.router_no || "—",
      simNumber: d.sim_number || "—",
      testedBy: (d.tested_by_name || d.tested_by || "—") as string,
      testedById: d.tested_by || "",
      status: d.status || "—",
      createdBy: (d.created_by_name || d.created_by || "—") as string,
      createdById: d.created_by || "",
      createdAt: d.created_at
        ? new Date(d.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          })
        : "—",
    }));
  }, [data?.data]);

  const total = data?.meta?.pagination?.total ?? 0;
  const totalPages = data?.meta?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / pageSize));

  const createMutation = useCreateTestingDeviceMutation();
  const bulkDeleteMutation = useBulkDeleteTestingDevicesMutation();
  const canCreateTesting = canCreateTestingDevice(currentUserRole, permissions);
  const canUpdateTesting = canUpdateTestingDevice(currentUserRole, permissions);
  const canDeleteTesting = canDeleteTestingDevice(currentUserRole, permissions);

  const handleRowEdit = useCallback((id: string) => {
    setEditingDeviceId(id);
    setShowEditPanel(true);
    setEditFormSubmitted(false);
  }, []);

  const handleRowDelete = useCallback((id: string) => {
    setSelectedIds([id]);
    setShowDeleteDialog(true);
  }, []);

  const getTestingColumnsKey = (entity: string) => `${entity}TableColumns`;
  const getTestingColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;

  const defaultColumns = useMemo(
    () =>
      getTestingDeviceColumns({
        canUpdate: canUpdateTesting,
        canDelete: canDeleteTesting,
        onEdit: handleRowEdit,
        onDelete: handleRowDelete,
        isMobile,
      }),
    [canDeleteTesting, canUpdateTesting, handleRowEdit, handleRowDelete, isMobile],
  );

  const getStoredTestingColumns = useCallback(
    (defaultCols: typeof defaultColumns) => {
      if (typeof window === "undefined") return defaultCols;
      try {
        const savedVisibility = window.localStorage.getItem(getTestingColumnsKey(tableEntityKey));
        let cols = defaultCols;
        if (savedVisibility) {
          const parsed: Array<{ field: string; visible: boolean }> = JSON.parse(savedVisibility);
          cols = defaultCols.map((col) => {
            const saved = parsed.find((s) => s.field === col.field);
            return saved ? { ...col, visible: saved.visible } : col;
          });
        }
        const savedOrder = window.localStorage.getItem(getTestingColumnOrderKey(tableEntityKey));
        if (!savedOrder) return cols;
        const order: string[] = JSON.parse(savedOrder);
        return [...cols].sort((a, b) => {
          const aIndex = order.indexOf(a.field);
          const bIndex = order.indexOf(b.field);
          if (aIndex === -1 && bIndex === -1) return 0;
          if (aIndex === -1) return 1;
          if (bIndex === -1) return -1;
          return aIndex - bIndex;
        });
      } catch {
        return defaultCols;
      }
    },
    [tableEntityKey],
  );

  const [columns, setColumns] = useState(() => getStoredTestingColumns(defaultColumns));

  const handleColumnsChange = useCallback(
    (updatedColumns: typeof defaultColumns) => {
      setColumns(updatedColumns);
      if (typeof window === "undefined") return;
      window.localStorage.setItem(
        getTestingColumnsKey(tableEntityKey),
        JSON.stringify(updatedColumns.map(({ field, visible }) => ({ field, visible }))),
      );
      window.localStorage.setItem(
        getTestingColumnOrderKey(tableEntityKey),
        JSON.stringify(updatedColumns.map(({ field }) => field)),
      );
    },
    [tableEntityKey],
  );

  const handleResetColumns = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(getTestingColumnsKey(tableEntityKey));
      window.localStorage.removeItem(getTestingColumnOrderKey(tableEntityKey));
    }
    setColumns(defaultColumns);
  }, [defaultColumns, tableEntityKey]);

  const cardColumns = useMemo(() => {
    const byField = new Map(columns.map((col) => [col.field, col]));
    const preferredOrder = [
      "device",
      "projectName",
      "epc",
      "type",
      "rsNo",
      "serialNumber",
      "imeiNumber",
      "macNo",
      "routerNo",
      "simNumber",
      "status",
      "testedBy",
      "actions",
    ];
    const ordered = preferredOrder
      .map((field) => byField.get(field))
      .filter(Boolean) as typeof columns;
    const remaining = columns.filter((col) => !preferredOrder.includes(col.field));
    return [...ordered, ...remaining];
  }, [columns]);

  const canDelete = canDeleteTesting && selectedIds.length > 0;
  const resetCreateForm = useCallback(
    () => setCreateForm(makeInitialCreateForm()),
    [makeInitialCreateForm],
  );
  const viewTabs = useMemo(
    () => [
      { key: "table", label: "", icon: <List className="h-4 w-4" /> },
      { key: "cards", label: "", icon: <LayoutGrid className="h-4 w-4" /> },
    ],
    [],
  );

  const typeOptions: Option[] = useMemo(
    () => [
      { value: "Type-1", label: "TYPE-1" },
      { value: "Type-2", label: "TYPE-2" },
      { value: "Type-3", label: "TYPE-3" },
      { value: "other", label: "Other" },
    ],
    [],
  );

  const deviceOptions: Option[] = useMemo(
    () => [
      { value: "DCU-1", label: "DCU-1" },
      { value: "DCU-2", label: "DCU-2" },
      { value: "SUBSTATION", label: "SUBSTATION" },
      { value: "other", label: "Other" },
    ],
    [],
  );

  const rsNoOptions: Option[] = useMemo(
    () => [
      { value: "RS485", label: "RS485" },
      { value: "RS232", label: "RS232" },
      { value: "other", label: "Other" },
    ],
    [],
  );

  const loadDeviceOptions = async (inputValue: string) => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return deviceOptions;
    return deviceOptions.filter((o) => o.label.toLowerCase().includes(q));
  };

  const statusOptions: Option[] = useMemo(
    () => TESTING_DEVICE_STATUSES.map((s) => ({ value: s, label: formatTestingStatusLabel(s) })),
    [],
  );
  const getDeviceNameFromDraft = useCallback((deviceDraft: DeviceDraft) => {
    return deviceDraft.deviceOption?.value === "other"
      ? deviceDraft.customDevice.trim()
      : deviceDraft.deviceOption?.value ?? "";
  }, []);
  const hasAnyCreateDevice = useMemo(
    () => createForm.devices.some((deviceDraft) => Boolean(getDeviceNameFromDraft(deviceDraft))),
    [createForm.devices, getDeviceNameFromDraft],
  );

  const loadTypeOptions = async (inputValue: string) => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return typeOptions;
    return typeOptions.filter(
      (o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q),
    );
  };

  const loadRsNoOptions = async (inputValue: string) => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return rsNoOptions;
    return rsNoOptions.filter((o) => o.label.toLowerCase().includes(q));
  };

  const loadStatusOptions = async (inputValue: string) => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return statusOptions;
    return statusOptions.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
  };

  useEffect(() => {
    if (!showEditPanel) return;
    if (!editingDevice) return;
    const formFromItem = makeFormFromItem(editingDevice);
    if (!isProjectScoped || !scopedProjectOption) {
      setEditForm(formFromItem);
      return;
    }
    setEditForm({
      ...formFromItem,
      project: scopedProjectOption,
      projectEpc: projectContext?.projectEpc ?? formFromItem.projectEpc,
    });
  }, [editingDevice, isProjectScoped, projectContext?.projectEpc, scopedProjectOption, showEditPanel]);

  const filterOptions = (opts: Option[], q: string) => {
    const lq = q.trim().toLowerCase();
    return lq ? opts.filter((o) => o.label.toLowerCase().includes(lq)) : opts;
  };

  const handleEditSave = async () => {
    if (!canUpdateTesting || !editingDeviceId) return;
    setEditFormSubmitted(true);
    const selectedProjectId = isProjectScoped
      ? projectContext?.projectId?.trim() || ""
      : editForm.project?.value?.trim() || "";
    const device =
      editForm.deviceOption?.value === "other" ? editForm.customDevice.trim() : editForm.deviceOption?.value ?? "";
    const rsNo =
      editForm.rsNoOption?.value === "other" ? editForm.customRsNo.trim() : editForm.rsNoOption?.value ?? "";
    const type = editForm.typeOption?.value === "other" ? editForm.customType.trim() : editForm.typeOption?.value ?? "";

    if (!selectedProjectId) {
      appToast.error("Project is required.");
      return;
    }
    if (!type.trim()) {
      appToast.error("Type is required.");
      return;
    }
    if (!device.trim()) {
      appToast.error("Device is required.");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: editingDeviceId,
        payload: {
          project_id: selectedProjectId || undefined,
          type: type || undefined,
          device: device || undefined,
          rs_no: rsNo || undefined,
          serial_number: editForm.serial_number.trim() || undefined,
          imei_number: editForm.imei_number.trim() || undefined,
          mac_no: editForm.mac_no.trim() || undefined,
          router_no: editForm.router_no.trim() || undefined,
          sim_number: editForm.sim_number.trim() || undefined,
          status: editForm.statusOption?.value || undefined,
          tested_by: editForm.testedByOption?.value || undefined,
        },
      });
      setShowEditPanel(false);
      setEditingDeviceId(null);
    } catch {
      // errors are toasted in the mutation
    }
  };

  const filterFields = useMemo(() => {
    const fields = [
      {
        key: "status",
        label: "Status",
        asyncLoadOptions: async (inputValue: string) => {
          const q = inputValue.trim().toLowerCase();
          const opts = TESTING_DEVICE_STATUSES.map((s) => ({
            value: s,
            label: formatTestingStatusLabel(s),
          }));
          return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
        },
      },
      {
        key: "tested_by",
        label: "Tested By",
        type: "select" as const,
        asyncLoadOptions: async (inputValue: string) => {
          const options = await loadUserOptions(inputValue);
          return options;
        },
      },
      {
        key: "created_from",
        label: "Created From",
        type: "date" as const,
        max: (filters: FilterValues) => filters.created_to || TODAY_INPUT_DATE,
      },
      {
        key: "created_to",
        label: "Created To",
        type: "date" as const,
        min: (filters: FilterValues) => filters.created_from || undefined,
        max: TODAY_INPUT_DATE,
      },
      {
        key: "updated_from",
        label: "Updated From",
        type: "date" as const,
        max: (filters: FilterValues) => filters.updated_to || TODAY_INPUT_DATE,
      },
      {
        key: "updated_to",
        label: "Updated To",
        type: "date" as const,
        min: (filters: FilterValues) => filters.updated_from || undefined,
        max: TODAY_INPUT_DATE,
      },
    ];

    if (isProjectScoped) return fields;

    return [
      {
        key: "project_name",
        label: "Project",
        type: "select" as const,
        asyncLoadOptions: async (inputValue: string) => {
          const options = await loadProjectOptions(inputValue);
          return options.map((opt) => ({ value: opt.label, label: opt.label }));
        },
      },
      ...fields,
    ];
  }, [isProjectScoped, filters]);

  const handleCreate = async () => {
    setFormSubmitted(true);
    const hasCustomTypeError = createForm.typeOption?.value === "other" && !createForm.customType.trim();
    const selectedProjectId = isProjectScoped
      ? projectContext?.projectId?.trim() || ""
      : createForm.project?.value || "";
    if (!selectedProjectId || !createForm.typeOption?.value || hasCustomTypeError) return;
    if (!hasAnyCreateDevice) {
      appToast.error("At least one device is required.");
      return;
    }
    try {
      const type =
        createForm.typeOption?.value === "other"
          ? createForm.customType.trim()
          : createForm.typeOption?.value ?? "";
      for (const deviceDraft of createForm.devices) {
        const deviceName = getDeviceNameFromDraft(deviceDraft);
        if (!deviceName) continue;
        const rsNo =
          deviceDraft.rsNoOption?.value === "other"
            ? deviceDraft.customRsNo.trim()
            : deviceDraft.rsNoOption?.value ?? "";
        await createMutation.mutateAsync({
          project_id: selectedProjectId,
          type: type ? type : null,
          device: deviceName || undefined,
          rs_no: rsNo || undefined,
          serial_number: deviceDraft.serial_number.trim() || undefined,
          imei_number: deviceDraft.imei_number.trim() || undefined,
          mac_no: deviceDraft.mac_no.trim() || undefined,
          router_no: deviceDraft.router_no.trim() || undefined,
          sim_number: deviceDraft.sim_number.trim() || undefined,
          status: deviceDraft.statusOption?.value || undefined,
        });
      }
      setShowCreatePanel(false);
      resetCreateForm();
      setFormSubmitted(false);
    } catch {
      // errors are toasted in the mutation
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!canDeleteTesting) return;

    try {
      await bulkDeleteMutation.mutateAsync(selectedIds);
      setSelectedIds([]);
      setShowDeleteDialog(false);
    } catch {
      // errors are toasted in the mutation
    }
  };

  const toolbarActions = useMemo(
    () => [
      canCreateTesting
        ? {
            key: "add",
            label: "New Device",
            icon: <Plus className="h-4 w-4" />,
            onClick: () => setShowCreatePanel(true),
            variant: "primary" as const,
          }
        : null,
      !isProjectScoped
        ? {
            key: "filters",
            label: "Filters",
            icon: <Filter className="h-4 w-4" />,
            onClick: () => setFilterPanelOpenRequested(true),
            variant: "outline" as const,
          }
        : null,
      !isProjectScoped
        ? {
            key: "columns",
            label: "Columns",
            icon: <Columns2 className="h-4 w-4" />,
            onClick: () => setColumnPanelOpenRequested(true),
            variant: "outline" as const,
            show: selectedView === "table",
          }
        : null,
      canDeleteTesting
        ? {
            key: "delete",
            label: "Delete",
            icon: <Trash2 className="h-4 w-4" />,
            onClick: () => setShowDeleteDialog(true),
            variant: "danger" as const,
            disabled: !canDelete,
          }
        : null,
    ].filter(Boolean) as Array<{
      key: string;
      label: string;
      icon: ReactNode;
      onClick: () => void;
      variant: "primary" | "outline" | "danger";
      disabled?: boolean;
    }>,
    [canCreateTesting, canDeleteTesting, canDelete, isProjectScoped, selectedView],
  );

  return (
    <div
      className={
        embedded
          ? "flex min-h-0 flex-1 flex-col overflow-hidden"
          : "flex h-full max-h-full min-h-0 flex-col overflow-hidden"
      }
    >
      <div className="mx-auto flex w-full min-h-0 flex-1 flex-col gap-4">
        {isProjectScoped ? (
          <>
            <CommonToolbar
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search devices, epc..."
              actions={toolbarActions}
            />
            <div className="mt-1 grid min-h-0 flex-1 gap-6">
              <div className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl ${gridTheme}`}>
                <CommonDataView
                  entityKey={tableEntityKey}
                  entityLabel="Testing Device"
                  selectedView="cards"
                  columns={cardColumns}
                  defaultColumns={defaultColumns}
                  data={rows}
                  loading={isLoading}
                  filters={filters}
                  onFiltersChange={setFilters}
                  getRowId={(row: TestingDeviceRow) => row.id}
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  totalPages={totalPages}
                  onPageChange={(newPage: number, newPageSize?: number) => {
                    setPage(newPage);
                    if (newPageSize) setPageSize(newPageSize);
                  }}
                  className="min-h-0 flex-1 [&_[class*='sm:grid-cols-2']]:!grid-cols-1 md:[&_[class*='sm:grid-cols-2']]:!grid-cols-2 [&_[class*='sm:grid-cols-2']]:!gap-4 [&_.group]:!w-full"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <CommonToolbar
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search devices, epc..."
              actions={toolbarActions}
              tabs={viewTabs}
              selectedTab={selectedView}
              onTabChange={(key) => setSelectedView(key as "table" | "cards")}
            />
            <div className="mt-1 grid min-h-0 flex-1 gap-6">
              <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${gridTheme}`}>
                <CommonDataView
                  entityKey={tableEntityKey}
                  entityLabel="Testing Device"
                  selectedView={effectiveSelectedView}
                  filterPanelRef={filterPanelRef}
                  refColumnPanel={columnPanelRef}
                  columns={columns}
                  defaultColumns={defaultColumns}
                  columnSelectorTitle="Testing Device Columns"
                  data={rows}
                  loading={isLoading}
                  gridOptions={gridOptions}
                  filterFields={filterFields}
                  filters={filters}
                  onFiltersChange={(next: FilterValues) => setFilters(next)}
                  onApplyFilters={() => {
                    setPage(1);
                  }}
                  onClearFilters={() => {
                    setFilters({});
                    setPage(1);
                  }}
                  onColumnsChange={handleColumnsChange}
                  onResetColumns={handleResetColumns}
                  getRowId={(row: TestingDeviceRow) => row.id}
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  totalPages={totalPages}
                  onSelectionChanged={canDeleteTesting ? setSelectedIds : undefined}
                  onPageChange={(newPage: number, newPageSize?: number) => {
                    setPage(newPage);
                    if (newPageSize) setPageSize(newPageSize);
                  }}
                  className="h-full min-h-full flex-1"
                />
              </div>
            </div>
          </>
        )}
      </div>

      <SidePanel
        open={canCreateTesting && showCreatePanel}
        title="Create Testing Device"
        onClose={() => setShowCreatePanel(false)}
      >
        <div className="flex flex-col gap-3">
          {isProjectScoped ? (
            <>
              <Input
                label="Project"
                star
                value={scopedProjectOption?.label || ""}
                disabled
              />
              <Input label="EPC" placeholder="—" value={createForm.projectEpc} disabled />
            </>
          ) : (
            <>
              <AsyncSelect
                label="Project"
                star
                placeholder="Search project…"
                errors={
                  formSubmitted && !createForm.project?.value
                    ? { message: "Project is required" }
                    : undefined
                }
                loadOptions={loadProjectOptions}
                value={createForm.project}
                onChange={async (v) => {
                  const next = (v as Option) ?? null;
                  setCreateForm((p) => ({ ...p, project: next, projectEpc: "" }));
                  if (next?.value) {
                    try {
                      const project = await getProjectById(next.value);
                      setCreateForm((p) => ({
                        ...p,
                        project: next,
                        projectEpc: (project?.epc ?? "") as string,
                      }));
                    } catch {
                      // ignore
                    }
                  }
                }}
                menuPortalTarget={document.body}
                menuPosition="fixed"
              />

              {createForm.project?.value && (
                <Input
                  label="EPC"
                  placeholder="—"
                  value={createForm.projectEpc}
                  disabled
                />
              )}
            </>
          )}

          <AsyncSelect
            label="Type"
            star
            placeholder="Select type…"
            errors={formSubmitted && !createForm.typeOption?.value ? { message: "Type is required" } : undefined}
            loadOptions={loadTypeOptions}
            value={createForm.typeOption}
            onChange={(v) => setCreateForm((p) => ({ ...p, typeOption: (v as Option) ?? null }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          {createForm.typeOption?.value === "other" && (
            <Input
              label="Type (Other)"
              placeholder="Inverter"
              value={createForm.customType}
              onChange={(e) => setCreateForm((p) => ({ ...p, customType: e.target.value }))}
              errors={formSubmitted && !createForm.customType.trim() ? { message: "Type is required" } : undefined}
            />
          )}

          <div className="mt-1 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Devices</h3>
            <Button
              variant="outline"
              className="h-9 px-3"
              onClick={() => setCreateForm((p) => ({ ...p, devices: [...p.devices, makeEmptyDeviceDraft()] }))}
            >
              <span className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Device
              </span>
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            {createForm.devices.map((deviceDraft, index) => (
              <div
                key={index}
                className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Device {index + 1}
                  </div>
                  <Button
                    variant="outline"
                    className="h-9 px-3"
                    disabled={createForm.devices.length === 1}
                    onClick={() =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <AsyncSelect
                      label="Device"
                      star
                      placeholder="DCU-1"
                      errors={
                        formSubmitted && !hasAnyCreateDevice && !getDeviceNameFromDraft(deviceDraft)
                          ? { message: "Device is required" }
                          : undefined
                      }
                      loadOptions={loadDeviceOptions}
                      value={deviceDraft.deviceOption}
                      onChange={(v) =>
                        setCreateForm((p) => ({
                          ...p,
                          devices: p.devices.map((d, i) =>
                            i === index ? { ...d, deviceOption: (v as Option) ?? null, customDevice: "" } : d,
                          ),
                        }))
                      }
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                    />
                    {deviceDraft.deviceOption?.value === "other" && (
                      <Input
                        placeholder="Enter device name"
                        value={deviceDraft.customDevice}
                        errors={
                          formSubmitted &&
                          !hasAnyCreateDevice &&
                          deviceDraft.deviceOption?.value === "other" &&
                          !deviceDraft.customDevice.trim()
                            ? { message: "Device is required" }
                            : undefined
                        }
                        onChange={(e) =>
                          setCreateForm((p) => ({
                            ...p,
                            devices: p.devices.map((d, i) =>
                              i === index ? { ...d, customDevice: e.target.value } : d,
                            ),
                          }))
                        }
                      />
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <AsyncSelect
                      label="RS No"
                      placeholder="Select RS…"
                      loadOptions={loadRsNoOptions}
                      value={deviceDraft.rsNoOption}
                      onChange={(v) =>
                        setCreateForm((p) => ({
                          ...p,
                          devices: p.devices.map((d, i) =>
                            i === index ? { ...d, rsNoOption: (v as Option) ?? null, customRsNo: "" } : d,
                          ),
                        }))
                      }
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                    />
                    {deviceDraft.rsNoOption?.value === "other" && (
                      <Input
                        placeholder="Enter RS number"
                        value={deviceDraft.customRsNo}
                        onChange={(e) =>
                          setCreateForm((p) => ({
                            ...p,
                            devices: p.devices.map((d, i) =>
                              i === index ? { ...d, customRsNo: e.target.value } : d,
                            ),
                          }))
                        }
                      />
                    )}
                  </div>

                  <Input
                    label="Serial Number"
                    value={deviceDraft.serial_number}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, serial_number: e.target.value } : d)),
                      }))
                    }
                  />
                  <Input
                    label="IMEI Number"
                    value={deviceDraft.imei_number}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, imei_number: e.target.value } : d)),
                      }))
                    }
                  />
                  <Input
                    label="MAC No"
                    value={deviceDraft.mac_no}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, mac_no: e.target.value } : d)),
                      }))
                    }
                  />
                  <Input
                    label="Router No"
                    value={deviceDraft.router_no}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, router_no: e.target.value } : d)),
                      }))
                    }
                  />
                  <Input
                    label="SIM Number"
                    value={deviceDraft.sim_number}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, sim_number: e.target.value } : d)),
                      }))
                    }
                  />

                  <AsyncSelect
                    label="Status"
                    placeholder="Select status…"
                    loadOptions={loadStatusOptions}
                    value={deviceDraft.statusOption}
                    onChange={(v) =>
                      setCreateForm((p) => ({
                        ...p,
                        devices: p.devices.map((d, i) => (i === index ? { ...d, statusOption: (v as Option) ?? null } : d)),
                      }))
                    }
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                resetCreateForm();
                setShowCreatePanel(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              loading={createMutation.isPending}
            >
              Create
            </Button>
          </div>
        </div>
      </SidePanel>

      <SidePanel
        open={canUpdateTesting && showEditPanel}
        title="Edit Testing Device"
        onClose={() => {
          if (updateMutation.isPending) return;
          setShowEditPanel(false);
          setEditingDeviceId(null);
          setEditFormSubmitted(false);
        }}
      >
        <div className="flex flex-col gap-3">
          {isEditingDeviceFetching && (
            <div className="rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-600 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              Loading…
            </div>
          )}

          {isProjectScoped ? (
            <>
              <Input
                label="Project"
                value={scopedProjectOption?.label || ""}
                disabled
              />
              <Input label="EPC" placeholder="—" value={editForm.projectEpc} disabled />
            </>
          ) : (
            <>
              <AsyncSelect
                label="Project"
                placeholder="Search project…"
                errors={
                  editFormSubmitted && !editForm.project?.value
                    ? { message: "Project is required" }
                    : undefined
                }
                loadOptions={loadProjectOptions}
                value={editForm.project}
                onChange={async (v) => {
                  const next = (v as Option) ?? null;
                  setEditForm((p) => ({ ...p, project: next, projectEpc: "" }));
                  if (next?.value) {
                    try {
                      const project = await getProjectById(next.value);
                      setEditForm((p) => ({
                        ...p,
                        project: next,
                        projectEpc: (project?.epc ?? "") as string,
                      }));
                    } catch {
                      // ignore
                    }
                  }
                }}
                menuPortalTarget={document.body}
                menuPosition="fixed"
              />

              {editForm.project?.value && (
                <Input label="EPC" placeholder="—" value={editForm.projectEpc} disabled />
              )}
            </>
          )}

          <AsyncSelect
            label="Type"
            placeholder="Select type…"
            errors={
              editFormSubmitted && !editForm.typeOption?.value
                ? { message: "Type is required" }
                : undefined
            }
            loadOptions={(q) => Promise.resolve(filterOptions(TYPE_OPTIONS, q))}
            value={editForm.typeOption}
            onChange={(v) => setEditForm((p) => ({ ...p, typeOption: (v as Option) ?? null, customType: "" }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
          {editForm.typeOption?.value === "other" && (
            <Input
              label="Type (Other)"
              placeholder="Enter type"
              value={editForm.customType}
              onChange={(e) => setEditForm((p) => ({ ...p, customType: e.target.value }))}
              errors={
                editFormSubmitted && !editForm.customType.trim()
                  ? { message: "Type is required" }
                  : undefined
              }
            />
          )}

          <div className="flex flex-col gap-1">
            <AsyncSelect
              label="Device"
              placeholder="DCU-1"
              errors={
                editFormSubmitted && !editForm.deviceOption?.value
                  ? { message: "Device is required" }
                  : undefined
              }
              loadOptions={(q) => Promise.resolve(filterOptions(DEVICE_OPTIONS, q))}
              value={editForm.deviceOption}
              onChange={(v) => setEditForm((p) => ({ ...p, deviceOption: (v as Option) ?? null, customDevice: "" }))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
            {editForm.deviceOption?.value === "other" && (
              <Input
                placeholder="Enter device name"
                value={editForm.customDevice}
                onChange={(e) => setEditForm((p) => ({ ...p, customDevice: e.target.value }))}
                errors={
                  editFormSubmitted && !editForm.customDevice.trim()
                    ? { message: "Device is required" }
                    : undefined
                }
              />
            )}
          </div>

          <div className="flex flex-col gap-1">
            <AsyncSelect
              label="RS No"
              placeholder="Select RS…"
              loadOptions={(q) => Promise.resolve(filterOptions(RS_NO_OPTIONS, q))}
              value={editForm.rsNoOption}
              onChange={(v) => setEditForm((p) => ({ ...p, rsNoOption: (v as Option) ?? null, customRsNo: "" }))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
            {editForm.rsNoOption?.value === "other" && (
              <Input
                placeholder="Enter RS number"
                value={editForm.customRsNo}
                onChange={(e) => setEditForm((p) => ({ ...p, customRsNo: e.target.value }))}
              />
            )}
          </div>

          <Input
            label="Serial Number"
            value={editForm.serial_number}
            onChange={(e) => setEditForm((p) => ({ ...p, serial_number: e.target.value }))}
          />
          <Input
            label="IMEI Number"
            value={editForm.imei_number}
            onChange={(e) => setEditForm((p) => ({ ...p, imei_number: e.target.value }))}
          />
          <Input
            label="MAC No"
            value={editForm.mac_no}
            onChange={(e) => setEditForm((p) => ({ ...p, mac_no: e.target.value }))}
          />
          <Input
            label="Router No"
            value={editForm.router_no}
            onChange={(e) => setEditForm((p) => ({ ...p, router_no: e.target.value }))}
          />
          <Input
            label="SIM Number"
            value={editForm.sim_number}
            onChange={(e) => setEditForm((p) => ({ ...p, sim_number: e.target.value }))}
          />

          <AsyncSelect
            label="Status"
            placeholder="Select status…"
            loadOptions={(q) => Promise.resolve(filterOptions(statusOptions, q))}
            value={editForm.statusOption}
            onChange={(v) => setEditForm((p) => ({ ...p, statusOption: (v as Option) ?? null }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          <AsyncSelect
            label="Tested By"
            placeholder="Search user…"
            loadOptions={loadUserOptions}
            value={editForm.testedByOption}
            onChange={(v) => setEditForm((p) => ({ ...p, testedByOption: (v as Option) ?? null }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (updateMutation.isPending) return;
                setShowEditPanel(false);
                setEditingDeviceId(null);
                setEditFormSubmitted(false);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleEditSave} loading={updateMutation.isPending}>
              <span className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                Save
              </span>
            </Button>
          </div>
        </div>
      </SidePanel>

      <ConfirmationDialog
        open={canDeleteTesting && showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleConfirmBulkDelete}
        title="Delete testing devices?"
        message={`This will delete ${selectedIds.length} testing device(s).`}
        confirmText="Delete"
        type="danger"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
}

export default TestingDevice;
