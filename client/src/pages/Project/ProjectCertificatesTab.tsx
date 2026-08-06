import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Download,
  Eye,
  FileText,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Spinner from "@/components/common/Spinner";
import appToast from "@/components/common/toast";
import { api, getErrorMessage, getErrorMessageAsync } from "@/services/api";
import { certificateEndpoints, documentEndpoints } from "@/services/endpoints";
import type { AppDocument } from "@/services/operations/documentAPI";
import { useListDocumentsQuery, uploadDocumentFile } from "@/services/operations/documentAPI";
import { useUpdateProjectMutation } from "@/services/operations/project/api";

interface Props {
  projectId: string;
  legacyCertificatePaths?: string[];
  className?: string;
}

type CertificateTypeValue = "itr" | "warranty" | "licence_key";

interface ItrFormData {
  project_id: string;
  order_id: string;
  project_name: string;
  so_code: string;
  customer_name: string;
  end_client: string;
  po_no: string;
  itr_no: string;
  itr_date: string;
  job_code: string;
  item_panel_sn: string;
  ref_drawing_1: string;
  ref_drawing_2: string;
  test_rows: ItrTestRow[];
  panel_images: string[];
}

interface ItrTestRow {
  page: number;
  sn: string;
  desc: string;
  criteria: string;
  obs: string;
  remarks: string;
  bold?: boolean;
  centerSn?: boolean;
}

interface ItrUploadedPhoto {
  document_id?: string;
  file_name: string;
  file_path: string;
  preview_url: string;
}

interface ItrPrefillResponse extends Partial<ItrFormData> {
  project_orders?: WarrantyOrderSummary[];
}

interface LicenceKeyFormData {
  project_id: string;
  order_id: string;
  date: string;
  client_name: string;
  address: string;
  contact_email: string;
  phone_number: string;
  end_client_first_word: string;
  software_name: string;
  so_code: string;
  license_key: string;
  number_of_users_licensed: string;
  valid_until: string;
}

interface LicenceKeyPrefillResponse extends Partial<LicenceKeyFormData> {
  project_orders?: WarrantyOrderSummary[];
}

interface WarrantyEquipmentDetail {
  item_name: string;
  serial_number: string;
  make: string;
  warranty_years: string;
}

interface WarrantyOrderSummary {
  id: string;
  po_number: string;
  so_code: string;
  order_date: string | null;
  actual_dispatch_date: string | null;
  expected_dispatch_date: string | null;
}

interface WarrantyFormData {
  project_id: string;
  order_id: string;
  project_name: string;
  company_name: string;
  state: string;
  city: string;
  ac_capacity: string;
  dc_capacity: string;
  epc: string;
  commissioning_date: string;
  customer_name: string;
  purchase_order_no: string;
  so_code: string;
  delivery_date: string;
  warranty_years: number | "";
  equipment_details: WarrantyEquipmentDetail[];
}

interface WarrantyPrefillResponse extends Partial<WarrantyFormData> {
  project_orders?: WarrantyOrderSummary[];
}

const CERTIFICATE_TYPES: Option[] = [
  { value: "itr", label: "ITR - Internal Test Report" },
  { value: "warranty", label: "Warranty Certificate" },
  { value: "licence_key", label: "License Key Certificate" },
];

const loadCertificateTypeOptions = async (input: string): Promise<Option[]> => {
  const q = input.toLowerCase();
  return CERTIFICATE_TYPES.filter((o) => !q || o.label.toLowerCase().includes(q));
};

const EMPTY_ITR_FORM: ItrFormData = {
  project_id: "",
  order_id: "",
  project_name: "",
  so_code: "",
  customer_name: "",
  end_client: "",
  po_no: "",
  itr_no: "",
  itr_date: "",
  job_code: "",
  item_panel_sn: "",
  ref_drawing_1: "",
  ref_drawing_2: "",
  test_rows: [],
  panel_images: [],
};

const EMPTY_LICENCE_KEY_FORM: LicenceKeyFormData = {
  project_id: "",
  order_id: "",
  date: new Date().toISOString().split("T")[0],
  client_name: "",
  address: "",
  contact_email: "",
  phone_number: "",
  end_client_first_word: "",
  software_name: "HK-SCADA",
  so_code: "",
  license_key: "",
  number_of_users_licensed: "1",
  valid_until: "Lifetime",
};

const EMPTY_WARRANTY_FORM: WarrantyFormData = {
  project_id: "",
  order_id: "",
  project_name: "",
  company_name: "",
  state: "",
  city: "",
  ac_capacity: "",
  dc_capacity: "",
  epc: "",
  commissioning_date: "",
  customer_name: "",
  purchase_order_no: "",
  so_code: "",
  delivery_date: "",
  warranty_years: 0,
  equipment_details: [],
};

const inputCls =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition-colors focus:ring-2 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500";

const tableInputCls =
  "h-full min-h-[72px] w-full rounded-md border border-neutral-200 bg-white px-2 py-1.5 text-xs text-neutral-900 align-middle outline-none transition-colors focus:ring-2 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const tableTextareaCls =
  "w-full rounded-md border border-neutral-200 bg-white px-2 py-2 text-xs text-neutral-900 outline-none transition-colors focus:ring-2 focus:ring-brand-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const labelCls = "mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400";
const sectionCardCls =
  "rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950";
const prefillCardCls =
  "rounded-xl border border-brand-100 bg-brand-50/40 p-4 dark:border-brand-900/30 dark:bg-brand-900/10";
const emptyStateCls =
  "rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-400";

const toDateInputValue = (value: string | null | undefined) =>
  value ? String(value).split("T")[0] : "";

const toSafeString = (value: unknown) => (value == null ? "" : String(value));

const formatDateForCertificate = (value: string | null | undefined) => {
  const normalized = toDateInputValue(value);
  if (!normalized) return "";

  const [year, month, day] = normalized.split("-");
  if (!year || !month || !day) return String(value || "");

  return `${day}/${month}/${year}`;
};

const normalizeItrTestRows = (rows: ItrTestRow[] | undefined) => {
  const safeRows = Array.isArray(rows) ? rows : [];
  return safeRows.map((row) => ({
    page: row.page === 2 ? 2 : 1,
    sn: row.sn ?? "",
    desc: row.desc ?? "",
    criteria: row.criteria ?? "",
    obs: row.obs ?? "",
    remarks: row.remarks ?? "",
    bold: Boolean(row.bold),
    centerSn: Boolean(row.centerSn),
  }));
};

const isImageFile = (file: File) =>
  ["image/jpeg", "image/jpg", "image/png"].includes(file.type.toLowerCase());

const buildWarrantyLabel = (order: WarrantyOrderSummary) => {
  const dateText = toDateInputValue(order.order_date);
  if (order.po_number && dateText) return `${order.po_number} (${dateText})`;
  return order.po_number || order.so_code || order.id;
};

const filterOptionsByInput = (options: Option[], input: string) => {
  const query = input.trim().toLowerCase();
  if (!query) {
    return options;
  }

  return options.filter((option) => option.label.toLowerCase().includes(query));
};

const mapOrderToOption = (order: WarrantyOrderSummary): Option => ({
  value: order.id,
  label: buildWarrantyLabel(order),
});

const normalizeWarrantyEquipmentDetails = (
  rows: WarrantyEquipmentDetail[] | undefined,
) => {
  const safeRows = Array.isArray(rows) ? rows : [];
  return safeRows.map((row) => ({
    item_name: row.item_name ?? "",
    serial_number: row.serial_number ?? "",
    make: row.make ?? "",
    warranty_years: row.warranty_years ?? "",
  }));
};

const formatWarrantyYearsText = (years: number) => {
  if (Number.isInteger(years)) {
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  return `${years} years`;
};

const normalizeStoredFilePath = (value: string) =>
  String(value || "")
    .trim()
    .replace(/^\{+|\}+$/g, "")
    .replace(/^"+|"+$/g, "");

const stripStoredFilePrefix = (name: string) =>
  name.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(?=.+$)/i,
    "",
  );

const getDisplayFileName = (fileName: string, filePath: string) => {
  const normalizedName = String(fileName || "").trim();
  if (normalizedName) {
    return normalizedName;
  }

  const fallbackName = filePath.split("/").pop() || filePath;
  return stripStoredFilePrefix(fallbackName);
};

const applyWarrantyYearsToEquipment = (
  rows: WarrantyEquipmentDetail[],
  years: number,
) =>
  rows.map((row, index) => ({
    ...row,
    warranty_years:
      index === 0
        ? `DCU & ROUTER WARRANTY IS OF ${String(years).replace(/\.0$/, "")} ${years === 1 ? "YEAR" : "YEARS"}.`
        : formatWarrantyYearsText(years),
  }));

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className={labelCls}>{label}</label>
    {children}
  </div>
);

const SectionCard = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <div className={sectionCardCls}>
    <div className="mb-3">
      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        {title}
      </p>
      {description ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{description}</p>
      ) : null}
    </div>
    {children}
  </div>
);

const PrefillSummaryCard = ({
  title,
  items,
}: {
  title: string;
  items: Array<[label: string, value: string]>;
}) => (
  <div className={prefillCardCls}>
    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
      {title}
    </p>
    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <span className="shrink-0 text-neutral-500 dark:text-neutral-400">
            {label}:
          </span>
          <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">
            {value || "-"}
          </span>
        </div>
      ))}
    </div>
  </div>
);

const WaitingForOrderState = ({ message }: { message: string }) => (
  <div className={emptyStateCls}>{message}</div>
);

const ProjectCertificatesTab: React.FC<Props> = ({
  projectId,
  legacyCertificatePaths = [],
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}) => {
  const [showModal, setShowModal] = useState(false);
  const [selectedType, setSelectedType] = useState<Option | null>(null);
  const [itrForm, setItrForm] = useState<ItrFormData>({
    ...EMPTY_ITR_FORM,
    project_id: projectId,
  });
  const [itrOrders, setItrOrders] = useState<WarrantyOrderSummary[]>([]);
  const [itrUploadedPhotos, setItrUploadedPhotos] = useState<ItrUploadedPhoto[]>([]);
  const [licenceKeyForm, setLicenceKeyForm] = useState<LicenceKeyFormData>({
    ...EMPTY_LICENCE_KEY_FORM,
    project_id: projectId,
  });
  const [licenceKeyOrders, setLicenceKeyOrders] = useState<WarrantyOrderSummary[]>([]);
  const [warrantyForm, setWarrantyForm] = useState<WarrantyFormData>({
    ...EMPTY_WARRANTY_FORM,
    project_id: projectId,
  });
  const [warrantyOrders, setWarrantyOrders] = useState<WarrantyOrderSummary[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [prefillLoading, setPrefillLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [openingFilePath, setOpeningFilePath] = useState<string | null>(null);
  const [previewingFilePath, setPreviewingFilePath] = useState<string | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [showFilePreview, setShowFilePreview] = useState(false);
  const [itrImagesUploading, setItrImagesUploading] = useState(false);
  const itrUploadedPhotosRef = useRef<ItrUploadedPhoto[]>([]);

  useEffect(() => {
    itrUploadedPhotosRef.current = itrUploadedPhotos;
  }, [itrUploadedPhotos]);

  const { data: projectDocuments = [] } = useListDocumentsQuery({ project_id: projectId });
  const updateProjectMutation = useUpdateProjectMutation();
  const certificateMeta: Record<
    CertificateTypeValue,
    { eyebrow: string; title: string; description: string; orderPlaceholder: string }
  > = {
    itr: {
      eyebrow: "Internal Test Report",
      title: "Build the ITR from a project order",
      description:
        "Choose the project PO first, then review the prefilled project details and complete the inspection report.",
      orderPlaceholder: "Search and select PO number...",
    },
    warranty: {
      eyebrow: "Warranty Certificate",
      title: "Generate the warranty certificate from a PO",
      description:
        "Select the PO to load project and equipment details, then adjust the delivery and warranty values before generating the PDF.",
      orderPlaceholder: "Search and select PO number...",
    },
    licence_key: {
      eyebrow: "License Key Certificate",
      title: "Generate the license key certificate from a PO",
      description:
        "Pick the related PO to load the linked software and client details, then review the certificate fields before generating the PDF.",
      orderPlaceholder: "Search and select PO number...",
    },
  };

  const certificateFiles = useMemo(() => {
    const explicitPaths = legacyCertificatePaths
      .map((filePath) => normalizeStoredFilePath(filePath))
      .filter(Boolean);
    const explicitPathSet = new Set(explicitPaths);
    const certificatePrefix = `documents/projects/${projectId}/certificates/`;

    const merged = new Map<
      string,
      {
        document_id?: string;
        file_path: string;
        file_name: string;
        uploaded_at?: string;
      }
    >();

    projectDocuments.forEach((document) => {
      if (
        explicitPathSet.has(document.file_path) ||
        document.file_path.startsWith(certificatePrefix)
      ) {
        merged.set(document.file_path, {
          document_id: document.id,
          file_path: document.file_path,
          file_name: document.file_name,
          uploaded_at: document.uploaded_at,
        });
      }
    });

    explicitPaths.forEach((filePath) => {
      if (!merged.has(filePath)) {
        merged.set(filePath, {
          file_path: filePath,
          file_name: "",
        });
      }
    });

    return Array.from(merged.values()).sort((left, right) => {
      const leftTime = left.uploaded_at ? new Date(left.uploaded_at).getTime() : 0;
      const rightTime = right.uploaded_at ? new Date(right.uploaded_at).getTime() : 0;
      if (leftTime !== rightTime) {
        return rightTime - leftTime;
      }

      const leftLegacyIndex = explicitPaths.indexOf(left.file_path);
      const rightLegacyIndex = explicitPaths.indexOf(right.file_path);
      return (leftLegacyIndex === -1 ? Number.MAX_SAFE_INTEGER : leftLegacyIndex) -
        (rightLegacyIndex === -1 ? Number.MAX_SAFE_INTEGER : rightLegacyIndex);
    });
  }, [legacyCertificatePaths, projectDocuments, projectId]);

  const itrOrderOptions = useMemo(() => itrOrders.map(mapOrderToOption), [itrOrders]);
  const licenceKeyOrderOptions = useMemo(
    () => licenceKeyOrders.map(mapOrderToOption),
    [licenceKeyOrders],
  );
  const warrantyOrderOptions = useMemo(
    () => warrantyOrders.map(mapOrderToOption),
    [warrantyOrders],
  );

  const selectedItrOrderOption = useMemo(
    () => itrOrderOptions.find((option) => option.value === itrForm.order_id) ?? null,
    [itrForm.order_id, itrOrderOptions],
  );
  const selectedLicenceKeyOrderOption = useMemo(
    () => licenceKeyOrderOptions.find((option) => option.value === licenceKeyForm.order_id) ?? null,
    [licenceKeyForm.order_id, licenceKeyOrderOptions],
  );
  const selectedWarrantyOrderOption = useMemo(
    () => warrantyOrderOptions.find((option) => option.value === warrantyForm.order_id) ?? null,
    [warrantyForm.order_id, warrantyOrderOptions],
  );

  const loadItrOrderOptions = useCallback(
    async (input: string) => filterOptionsByInput(itrOrderOptions, input),
    [itrOrderOptions],
  );
  const loadLicenceKeyOrderOptions = useCallback(
    async (input: string) => filterOptionsByInput(licenceKeyOrderOptions, input),
    [licenceKeyOrderOptions],
  );
  const loadWarrantyOrderOptions = useCallback(
    async (input: string) => filterOptionsByInput(warrantyOrderOptions, input),
    [warrantyOrderOptions],
  );

  const setItrField = (field: keyof ItrFormData, value: string) =>
    setItrForm((prev) => ({ ...prev, [field]: value }));

  const clearItrUploadedPhotos = () =>
    setItrUploadedPhotos((prev) => {
      prev.forEach((photo) => {
        if (photo.preview_url) {
          URL.revokeObjectURL(photo.preview_url);
        }
      });
      return [];
    });

  const setItrTestRowField = (
    index: number,
    field: keyof ItrTestRow,
    value: string,
  ) =>
    setItrForm((prev) => ({
      ...prev,
      test_rows: prev.test_rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    }));

  const insertItrTestRow = (index: number) =>
    setItrForm((prev) => {
      const sourceRow = prev.test_rows[index] ?? prev.test_rows[prev.test_rows.length - 1];
      const nextRow: ItrTestRow = {
        page: sourceRow?.page === 2 ? 2 : 1,
        sn: "",
        desc: "",
        criteria: "",
        obs: "",
        remarks: "",
        bold: false,
        centerSn: false,
      };

      const nextRows = [...prev.test_rows];
      nextRows.splice(index + 1, 0, nextRow);

      return {
        ...prev,
        test_rows: nextRows,
      };
    });

  const removeItrTestRow = (index: number) =>
    setItrForm((prev) => {
      if (prev.test_rows.length <= 1) {
        return prev;
      }

      return {
        ...prev,
        test_rows: prev.test_rows.filter((_, rowIndex) => rowIndex !== index),
      };
    });

  const setLicenceKeyField = (field: keyof LicenceKeyFormData, value: string) =>
    setLicenceKeyForm((prev) => ({ ...prev, [field]: value }));

  const setWarrantyField = (field: keyof WarrantyFormData, value: string | number) =>
    setWarrantyForm((prev) => {
      if (field !== "warranty_years") {
        return { ...prev, [field]: value };
      }

      if (value === "") {
        return {
          ...prev,
          warranty_years: "",
        };
      }

      const years = typeof value === "number" ? value : Number(value);
      const safeYears: number =
        Number.isFinite(years) && years >= 0 ? years : 0;

      return {
        ...prev,
        warranty_years: safeYears,
        equipment_details:
          safeYears > 0
            ? applyWarrantyYearsToEquipment(prev.equipment_details, safeYears)
            : prev.equipment_details,
      };
    });

  const setWarrantyEquipmentField = (
    index: number,
    field: keyof WarrantyEquipmentDetail,
    value: string,
  ) =>
    setWarrantyForm((prev) => ({
      ...prev,
      equipment_details: prev.equipment_details.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    }));

  const handleItrOrderChange = (option: Option | null) => {
    const nextOrderId = option?.value ?? "";
    clearItrUploadedPhotos();
    setItrForm({
      ...EMPTY_ITR_FORM,
      project_id: projectId,
      order_id: nextOrderId,
    });

    if (nextOrderId) {
      void loadItrPrefillForOrder(nextOrderId);
    }
  };

  const handleLicenceKeyOrderChange = (option: Option | null) => {
    const nextOrderId = option?.value ?? "";
    setLicenceKeyForm((prev) => ({
      ...EMPTY_LICENCE_KEY_FORM,
      project_id: projectId,
      order_id: nextOrderId,
      date: prev.date || EMPTY_LICENCE_KEY_FORM.date,
    }));

    if (nextOrderId) {
      void loadLicenceKeyPrefillForOrder(nextOrderId);
    }
  };

  const handleWarrantyOrderChange = (option: Option | null) => {
    const nextOrderId = option?.value ?? "";
    setWarrantyForm((prev) => ({
      ...EMPTY_WARRANTY_FORM,
      project_id: projectId,
      order_id: nextOrderId,
      delivery_date: prev.delivery_date,
    }));

    if (nextOrderId) {
      void loadWarrantyPrefillForOrder(nextOrderId);
    }
  };

  useEffect(() => {
    if (selectedType?.value !== "itr") return;

    const loadItrOrders = async () => {
      setOrdersLoading(true);
      try {
        const { data } = await api.get<{ success: boolean; data: ItrPrefillResponse }>(
          certificateEndpoints.ITR_PREFILL(projectId),
        );
        setItrOrders(data.data?.project_orders ?? []);
      } catch (error) {
        appToast.error(getErrorMessage(error) || "Failed to load orders");
      } finally {
        setOrdersLoading(false);
      }
    };

    void loadItrOrders();
  }, [projectId, selectedType]);

  useEffect(() => {
    if (selectedType?.value !== "licence_key") return;

    const loadLicenceKeyOrders = async () => {
      setOrdersLoading(true);
      try {
        const { data } = await api.get<{ success: boolean; data: LicenceKeyPrefillResponse }>(
          certificateEndpoints.LICENCE_KEY_PREFILL(projectId),
        );
        setLicenceKeyOrders(data.data?.project_orders ?? []);
      } catch (error) {
        appToast.error(getErrorMessage(error) || "Failed to load orders");
      } finally {
        setOrdersLoading(false);
      }
    };

    void loadLicenceKeyOrders();
  }, [projectId, selectedType]);

  useEffect(() => {
    if (selectedType?.value !== "warranty") return;

    const loadWarrantyOrders = async () => {
      setOrdersLoading(true);
      try {
        const { data } = await api.get<{ success: boolean; data: WarrantyPrefillResponse }>(
          certificateEndpoints.WARRANTY_PREFILL(projectId),
        );
        setWarrantyOrders(data.data?.project_orders ?? []);
      } catch (error) {
        appToast.error(getErrorMessage(error) || "Failed to load orders");
      } finally {
        setOrdersLoading(false);
      }
    };

    void loadWarrantyOrders();
  }, [projectId, selectedType]);

  const loadLicenceKeyPrefillForOrder = async (orderId: string) => {
    setPrefillLoading(true);
    try {
      const { data } = await api.get<{ success: boolean; data: LicenceKeyPrefillResponse }>(
        certificateEndpoints.LICENCE_KEY_PREFILL(projectId),
        {
          params: { order_id: orderId },
        },
      );
      const payload = data.data ?? {};
      if (payload.project_orders?.length) setLicenceKeyOrders(payload.project_orders);
      setLicenceKeyForm((prev) => ({
        ...prev,
        ...payload,
        project_id: projectId,
        order_id: payload.order_id ?? orderId,
        date: prev.date,
      }));
    } catch (error) {
      appToast.error(getErrorMessage(error) || "Failed to refresh order details");
    } finally {
      setPrefillLoading(false);
    }
  };

  const loadItrPrefillForOrder = async (orderId: string) => {
    setPrefillLoading(true);
    try {
      const { data } = await api.get<{ success: boolean; data: ItrPrefillResponse }>(
        certificateEndpoints.ITR_PREFILL(projectId),
        {
          params: { order_id: orderId },
        },
      );
      const payload = data.data ?? {};
      if (payload.project_orders?.length) setItrOrders(payload.project_orders);
      setItrForm((prev) => ({
        ...prev,
        ...payload,
        project_id: projectId,
        order_id: payload.order_id ?? orderId,
        test_rows: normalizeItrTestRows(payload.test_rows),
        panel_images: Array.isArray(payload.panel_images)
          ? payload.panel_images.filter((item): item is string => typeof item === "string")
          : prev.panel_images,
      }));
    } catch (error) {
      appToast.error(getErrorMessage(error) || "Failed to refresh order details");
    } finally {
      setPrefillLoading(false);
    }
  };

  const loadWarrantyPrefillForOrder = async (orderId: string) => {
    setPrefillLoading(true);
    try {
      const { data } = await api.get<{ success: boolean; data: WarrantyPrefillResponse }>(
        certificateEndpoints.WARRANTY_PREFILL(projectId),
        {
          params: { order_id: orderId },
        },
      );
      const payload = data.data ?? {};
      if (payload.project_orders?.length) setWarrantyOrders(payload.project_orders);
      setWarrantyForm((prev) => ({
        ...prev,
        ...payload,
        project_id: projectId,
        order_id: payload.order_id ?? orderId,
        commissioning_date: toDateInputValue(payload.commissioning_date),
        delivery_date: prev.delivery_date,
        warranty_years:
          payload.warranty_years === undefined || payload.warranty_years === null
            ? prev.warranty_years
            : Number(payload.warranty_years) || 0,
        equipment_details: normalizeWarrantyEquipmentDetails(payload.equipment_details),
      }));
    } catch (error) {
      appToast.error(getErrorMessage(error) || "Failed to refresh order details");
    } finally {
      setPrefillLoading(false);
    }
  };

  const resetModal = () => {
    clearItrUploadedPhotos();
    setShowModal(false);
    setSelectedType(null);
    setItrForm({ ...EMPTY_ITR_FORM, project_id: projectId });
    setItrOrders([]);
    setLicenceKeyForm({ ...EMPTY_LICENCE_KEY_FORM, project_id: projectId });
    setLicenceKeyOrders([]);
    setWarrantyForm({ ...EMPTY_WARRANTY_FORM, project_id: projectId });
    setWarrantyOrders([]);
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl(null);
    }
    setShowPdfPreview(false);
  };

  useEffect(() => {
    return () => {
      itrUploadedPhotosRef.current.forEach((photo) => {
        if (photo.preview_url) {
          URL.revokeObjectURL(photo.preview_url);
        }
      });
    };
  }, []);

  const getCertificateFileName = () =>
    selectedType?.value === "licence_key"
      ? `LicenseKey-${licenceKeyForm.client_name || "certificate"}-${licenceKeyForm.so_code || "key"}.pdf`
      : selectedType?.value === "warranty"
      ? `Warranty-${warrantyForm.project_name || "project"}-${warrantyForm.purchase_order_no || "certificate"}.pdf`
      : `ITR-${itrForm.project_name || "project"}-${itrForm.itr_no || "certificate"}.pdf`;

  const getCertificatePayload = () => {
    if (selectedType?.value === "licence_key") return licenceKeyForm;
    if (selectedType?.value === "warranty") return {
      ...warrantyForm,
      warranty_years: warrantyForm.warranty_years === "" ? 0 : Number(warrantyForm.warranty_years),
    };
    const itrPayload = {
      project_id: toSafeString(itrForm.project_id),
      project_name: toSafeString(itrForm.project_name),
      so_code: toSafeString(itrForm.so_code),
      customer_name: toSafeString(itrForm.customer_name),
      end_client: toSafeString(itrForm.end_client),
      po_no: toSafeString(itrForm.po_no),
      itr_no: toSafeString(itrForm.itr_no),
      itr_date: formatDateForCertificate(itrForm.itr_date),
      job_code: toSafeString(itrForm.job_code),
      item_panel_sn: toSafeString(itrForm.item_panel_sn),
      ref_drawing_1: toSafeString(itrForm.ref_drawing_1),
      ref_drawing_2: toSafeString(itrForm.ref_drawing_2),
      panel_images: itrForm.panel_images.map((path) => toSafeString(path)).filter(Boolean),
      test_rows: itrForm.test_rows.map((row) => ({
        page: row.page,
        sn: toSafeString(row.sn),
        desc: toSafeString(row.desc),
        criteria: toSafeString(row.criteria),
        obs: toSafeString(row.obs),
        remarks: toSafeString(row.remarks),
        bold: Boolean(row.bold),
        centerSn: Boolean(row.centerSn),
      })),
    };
    return itrForm.order_id ? { ...itrPayload, order_id: itrForm.order_id } : itrPayload;
  };

  const getCertificateEndpoint = () =>
    selectedType?.value === "licence_key"
      ? certificateEndpoints.LICENCE_KEY_CREATE
      : selectedType?.value === "warranty"
      ? certificateEndpoints.WARRANTY_CREATE
      : certificateEndpoints.ITR_PDF;

  const validateBeforeGenerate = () => {
    if (selectedType?.value === "licence_key") {
      if (!licenceKeyForm.order_id) {
        appToast.error("Select an order for the license key certificate");
        return false;
      }
      if (!licenceKeyForm.date) {
        appToast.error("Date is required");
        return false;
      }
    }

    if (selectedType?.value === "itr" && !itrForm.order_id) {
      appToast.error("Select an order for the ITR certificate");
      return false;
    }

    if (selectedType?.value === "warranty") {
      if (!warrantyForm.order_id) {
        appToast.error("Select an order for the warranty certificate");
        return false;
      }
      if (!warrantyForm.delivery_date) {
        appToast.error("Delivery date is required");
        return false;
      }
    }

    return true;
  };

  const createCertificateBlob = async () => {
    const response = await api.post(getCertificateEndpoint(), getCertificatePayload(), {
      responseType: "blob",
    });

    return new Blob([response.data as BlobPart], { type: "application/pdf" });
  };

  const handleItrImageUpload = async (files: FileList | null) => {
    if (!files?.length) {
      return;
    }

    const selectedFiles = Array.from(files).filter(isImageFile);

    if (selectedFiles.length !== files.length) {
      appToast.error("Only PNG and JPG image files are allowed");
    }

    if (selectedFiles.length === 0) {
      return;
    }

    if (!itrForm.project_id) {
      appToast.error("Project is required before uploading images");
      return;
    }

    const remainingSlots = Math.max(0, 10 - itrForm.panel_images.length);
    const filesToUpload = selectedFiles.slice(0, remainingSlots);

    if (filesToUpload.length < selectedFiles.length) {
      appToast.error("You can upload up to 10 photos for one ITR");
    }

    if (filesToUpload.length === 0) {
      return;
    }

    setItrImagesUploading(true);

    try {
      const uploadedPhotos: ItrUploadedPhoto[] = [];

      for (const file of filesToUpload) {
        const uploadedDocument = await uploadDocumentFile({
          file,
          project_id: itrForm.project_id,
          order_id: itrForm.order_id || undefined,
          usage: "project_certificate",
        });

        uploadedPhotos.push({
          document_id: uploadedDocument.id,
          file_name: uploadedDocument.file_name || file.name,
          file_path: uploadedDocument.file_path,
          preview_url: URL.createObjectURL(file),
        });
      }

      if (uploadedPhotos.length > 0) {
        setItrUploadedPhotos((prev) => [...prev, ...uploadedPhotos]);
        setItrForm((prev) => ({
          ...prev,
          panel_images: [...prev.panel_images, ...uploadedPhotos.map((photo) => photo.file_path)],
        }));
        appToast.success(
          uploadedPhotos.length === 1
            ? "ITR photo uploaded successfully"
            : `${uploadedPhotos.length} ITR photos uploaded successfully`,
        );
      }
    } catch (error) {
      appToast.error((await getErrorMessageAsync(error)) || "Failed to upload ITR photos");
    } finally {
      setItrImagesUploading(false);
    }
  };

  const removeItrImage = (filePath: string) => {
    setItrUploadedPhotos((prev) => {
      const next = prev.filter((photo) => {
        if (photo.file_path === filePath) {
          if (photo.preview_url) {
            URL.revokeObjectURL(photo.preview_url);
          }
          return false;
        }
        return true;
      });
      return next;
    });

    setItrForm((prev) => ({
      ...prev,
      panel_images: prev.panel_images.filter((path) => path !== filePath),
    }));
  };

  const handlePreview = async () => {
    if (!validateBeforeGenerate()) {
      return;
    }

    setDownloading(true);
    try {
      const blob = await createCertificateBlob();
      const url = URL.createObjectURL(blob);
      
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
      
      setPdfPreviewUrl(url);
      setShowPdfPreview(true);
    } catch (error) {
      appToast.error((await getErrorMessageAsync(error)) || "Failed to generate PDF preview");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadFromPreview = () => {
    if (!pdfPreviewUrl) return;
    
    const a = document.createElement("a");
    a.href = pdfPreviewUrl;
    a.download = getCertificateFileName();
    a.click();
    appToast.success(
      selectedType?.value === "licence_key"
        ? "License key certificate downloaded"
        : selectedType?.value === "warranty"
        ? "Warranty certificate downloaded"
        : "ITR PDF downloaded",
    );
  };

  const handleGenerate = async () => {
    if (!validateBeforeGenerate()) {
      return;
    }

    setGenerating(true);

    try {
      const blob = await createCertificateBlob();
      const file = new File([blob], getCertificateFileName(), {
        type: "application/pdf",
      });

      const uploadedDocument = await uploadDocumentFile({
        file,
        project_id: projectId,
        usage: "project_certificate",
      });

      const normalizedExistingCertificates = legacyCertificatePaths
        .map((filePath) => normalizeStoredFilePath(filePath))
        .filter(Boolean);

      const nextCertificates = Array.from(
        new Set([uploadedDocument.file_path, ...normalizedExistingCertificates]),
      );

      await updateProjectMutation.mutateAsync({
        id: projectId,
        payload: {
          certificate: nextCertificates,
        },
      });
      resetModal();
    } catch (error) {
      appToast.error((await getErrorMessageAsync(error)) || "Failed to generate certificate");
    } finally {
      setGenerating(false);
    }
  };

  const getDocumentDownloadUrl = async (documentId: string) => {
    const { data } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
      documentEndpoints.GET_DOWNLOAD_URL(documentId),
    );
    return data.data.downloadUrl;
  };

  const resolveCertificateDocumentId = async (file: (typeof certificateFiles)[number]) => {
    const filePath = normalizeStoredFilePath(file.file_path);

    const tryDocumentId = async (documentId?: string) => {
      if (!documentId) return undefined;
      try {
        await getDocumentDownloadUrl(documentId);
        return documentId;
      } catch {
        return undefined;
      }
    };

    if (file.document_id) {
      const validId = await tryDocumentId(file.document_id);
      if (validId) {
        return validId;
      }
    }

    const { data } = await api.get<{ success: boolean; data: AppDocument[] }>(
      documentEndpoints.LIST_DOCUMENTS,
      {
        params: {
          project_id: projectId,
          file_path: filePath,
          include_system_files: true,
          limit: 1,
        },
      },
    );

    const foundDocument = Array.isArray(data.data) ? data.data[0] : undefined;
    if (foundDocument?.id) {
      return foundDocument.id;
    }

    const fallbackName = stripStoredFilePrefix(filePath.split("/").pop() || filePath);
    if (fallbackName) {
      const { data: fallbackData } = await api.get<{ success: boolean; data: AppDocument[] }>(
        documentEndpoints.LIST_DOCUMENTS,
        {
          params: {
            project_id: projectId,
            search: fallbackName,
            include_system_files: true,
            limit: 5,
          },
        },
      );

      const matchByPath = Array.isArray(fallbackData.data)
        ? fallbackData.data.find((doc) => normalizeStoredFilePath(doc.file_path) === filePath)
        : undefined;

      if (matchByPath?.id) {
        return matchByPath.id;
      }
    }

    throw new Error("Certificate document record not found");
  };

  const handlePreviewCertificate = async (file: (typeof certificateFiles)[number]) => {
    try {
      setPreviewingFilePath(file.file_path);
      const documentId = await resolveCertificateDocumentId(file);
      const url = await getDocumentDownloadUrl(documentId);
      setFilePreviewUrl(url);
      setShowFilePreview(true);
    } catch (error) {
      appToast.error(getErrorMessage(error) || "Failed to preview certificate");
    } finally {
      setPreviewingFilePath(null);
    }
  };

  const handleDownloadCertificate = async (file: (typeof certificateFiles)[number]) => {
    try {
      setOpeningFilePath(file.file_path);
      const documentId = await resolveCertificateDocumentId(file);
      const url = await getDocumentDownloadUrl(documentId);
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Download failed");
      }
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = getDisplayFileName(file.file_name, file.file_path);
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
    } catch (error) {
      appToast.error(getErrorMessage(error) || "Failed to download certificate");
    } finally {
      setOpeningFilePath(null);
    }
  };

  const activeCertificateMeta = selectedType
    ? certificateMeta[selectedType.value as CertificateTypeValue]
    : null;

  return (
    <div className={className}>
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Project Certificates
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Generate, upload, and open certificates for this project.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" />
            Add Certificate
          </button>
        </div>

        <div className="mt-8">
          {certificateFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 py-14 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-400">
              <Award className="mb-3 h-12 w-12 opacity-40" />
              <p className="text-sm font-medium">No certificates generated yet</p>
              <p className="mt-1 text-xs">Click "Add Certificate" to generate and upload one.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {certificateFiles.map((file) => (
                <div
                  key={file.file_path}
                  className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/60 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-500/40 dark:hover:bg-neutral-800/80"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800">
                    <Award className="h-5 w-5 text-neutral-500 dark:text-neutral-300" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {getDisplayFileName(file.file_name, file.file_path)}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Uploaded to project certificates
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePreviewCertificate(file)}
                      disabled={previewingFilePath === file.file_path}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-brand-400 dark:hover:bg-brand-500/10"
                    >
                      {previewingFilePath === file.file_path ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadCertificate(file)}
                      disabled={openingFilePath === file.file_path}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60 dark:text-neutral-400 dark:hover:bg-neutral-800"
                    >
                      {openingFilePath === file.file_path ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl dark:border dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-brand-500" />
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Generate Certificate
                </h3>
              </div>
              <button
                type="button"
                onClick={resetModal}
                className="rounded-lg p-1 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-6">
              <AsyncSelect
                label="Certificate Type"
                star
                placeholder="Select certificate type..."
                loadOptions={loadCertificateTypeOptions}
                defaultOptions
                value={selectedType}
                onChange={(val) => setSelectedType(val as Option | null)}
              />

              {activeCertificateMeta ? (
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
                    {activeCertificateMeta.eyebrow}
                  </p>
                  <h4 className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {activeCertificateMeta.title}
                  </h4>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {activeCertificateMeta.description}
                  </p>
                </div>
              ) : null}

              {selectedType?.value === "itr" ? (
                <div className="flex flex-col gap-4">
                  <AsyncSelect
                    label="PO Number"
                    star
                    placeholder={certificateMeta.itr.orderPlaceholder}
                    loadOptions={loadItrOrderOptions}
                    defaultOptions
                    value={selectedItrOrderOption}
                    isLoading={ordersLoading || prefillLoading}
                    isDisabled={ordersLoading}
                    onChange={(value) => handleItrOrderChange((value as Option | null) ?? null)}
                  />

                  {!itrForm.order_id ? (
                    <WaitingForOrderState message="Select a PO number to load the project-linked ITR details and continue with the inspection form." />
                  ) : null}

                  {prefillLoading ? (
                    <div className="flex h-32 items-center justify-center">
                      <Spinner size="3" />
                    </div>
                  ) : null}

                  {itrForm.order_id && !prefillLoading ? (
                    <>
                      <PrefillSummaryCard
                        title="ITR Details (Pre-filled)"
                        items={[
                          ["Project", itrForm.project_name],
                          ["Customer", itrForm.customer_name],
                          ["End Client", itrForm.end_client],
                          ["PO Number", itrForm.po_no],
                          ["SO Code", itrForm.so_code],
                          ["Job Code", itrForm.job_code],
                        ]}
                      />

                      <SectionCard title="Certificate Details">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Field label="ITR No.">
                            <input
                              className={inputCls}
                              placeholder="Enter ITR number"
                              value={itrForm.itr_no}
                              onChange={(e) => setItrField("itr_no", e.target.value)}
                            />
                          </Field>
                          <Field label="ITR Date">
                            <input
                              type="date"
                              className={inputCls}
                              value={toDateInputValue(itrForm.itr_date)}
                              onChange={(e) => setItrField("itr_date", e.target.value)}
                            />
                          </Field>
                          <Field label="Item & Panel SN">
                            <input
                              className={inputCls}
                              placeholder="Enter item / panel serial number"
                              value={itrForm.item_panel_sn}
                              onChange={(e) => setItrField("item_panel_sn", e.target.value)}
                            />
                          </Field>
                          <Field label="Reference Drawing 1">
                            <input
                              className={inputCls}
                              placeholder="Enter reference drawing 1"
                              value={itrForm.ref_drawing_1}
                              onChange={(e) => setItrField("ref_drawing_1", e.target.value)}
                            />
                          </Field>
                          <Field label="Reference Drawing 2">
                            <input
                              className={inputCls}
                              placeholder="Enter reference drawing 2"
                              value={itrForm.ref_drawing_2}
                              onChange={(e) => setItrField("ref_drawing_2", e.target.value)}
                            />
                          </Field>
                        </div>
                      </SectionCard>

                      <SectionCard
                        title="Inspection Table"
                        description="This is one continuous table in the form. PDF pages will split automatically during generation."
                      >
                        <div className="overflow-x-auto">
                          <table className="min-w-[1120px] table-fixed border-collapse text-xs">
                            <thead>
                              <tr className="bg-neutral-50 dark:bg-neutral-900">
                                <th className="w-20 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">SN</th>
                                <th className="w-72 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">Test Description</th>
                                <th className="w-72 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">Criteria / Reference</th>
                                <th className="w-32 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">Observation</th>
                                <th className="w-56 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">Remarks</th>
                                <th className="w-28 border border-neutral-200 px-2 py-2 text-left font-semibold dark:border-neutral-800">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {itrForm.test_rows.map((row, index) => (
                                <tr
                                  key={`itr-row-${index}`}
                                  className={row.bold ? "bg-neutral-50 dark:bg-neutral-900/60" : ""}
                                >
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] items-center">
                                      <input
                                        className={tableInputCls}
                                        value={row.sn}
                                        onChange={(e) => setItrTestRowField(index, "sn", e.target.value)}
                                      />
                                    </div>
                                  </td>
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] items-center">
                                      <textarea
                                        className={tableTextareaCls}
                                        rows={3}
                                        value={row.desc}
                                        onChange={(e) => setItrTestRowField(index, "desc", e.target.value)}
                                      />
                                    </div>
                                  </td>
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] items-center">
                                      <textarea
                                        className={tableTextareaCls}
                                        rows={3}
                                        value={row.criteria}
                                        onChange={(e) => setItrTestRowField(index, "criteria", e.target.value)}
                                      />
                                    </div>
                                  </td>
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] items-center">
                                      <input
                                        className={tableInputCls}
                                        value={row.obs}
                                        onChange={(e) => setItrTestRowField(index, "obs", e.target.value)}
                                      />
                                    </div>
                                  </td>
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] items-center">
                                      <textarea
                                        className={tableTextareaCls}
                                        rows={3}
                                        value={row.remarks}
                                        onChange={(e) => setItrTestRowField(index, "remarks", e.target.value)}
                                      />
                                    </div>
                                  </td>
                                  <td className="border border-neutral-200 p-1 align-top dark:border-neutral-800">
                                    <div className="flex h-full min-h-[72px] flex-col justify-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => insertItrTestRow(index)}
                                        className="inline-flex items-center justify-center gap-1 rounded-md border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
                                      >
                                        <Plus className="h-3 w-3" />
                                        Add Below
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeItrTestRow(index)}
                                        disabled={itrForm.test_rows.length <= 1}
                                        className="inline-flex items-center justify-center gap-1 rounded-md border border-red-200 px-2 py-1.5 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                                      >
                                        <X className="h-3 w-3" />
                                        Remove
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </SectionCard>

                      <SectionCard
                        title="Uploaded Photos"
                        description="Uploaded images will appear from page 3 onward in the PDF, with 2 photos per page."
                      >
                        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-end">
                          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900">
                            {itrImagesUploading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Plus className="h-4 w-4" />
                            )}
                            Upload Photos
                            <input
                              type="file"
                              accept="image/png,image/jpeg"
                              multiple
                              className="hidden"
                              disabled={itrImagesUploading}
                              onChange={(e) => {
                                void handleItrImageUpload(e.target.files);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>

                        {itrUploadedPhotos.length === 0 ? (
                          <WaitingForOrderState message="No photos uploaded yet." />
                        ) : (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {itrUploadedPhotos.map((photo) => (
                              <div
                                key={photo.file_path}
                                className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60"
                              >
                                <div className="aspect-[4/3] bg-white dark:bg-neutral-950">
                                  <img
                                    src={photo.preview_url}
                                    alt={photo.file_name}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3 px-3 py-3">
                                  <p className="min-w-0 flex-1 truncate text-xs font-medium text-neutral-700 dark:text-neutral-200">
                                    {photo.file_name}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => removeItrImage(photo.file_path)}
                                    className="inline-flex items-center justify-center rounded-md border border-red-200 px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </SectionCard>
                    </>
                  ) : null}
                </div>
              ) : null}

              {selectedType?.value === "licence_key" ? (
                <div className="flex flex-col gap-4">
                  <AsyncSelect
                    label="PO Number"
                    star
                    placeholder={certificateMeta.licence_key.orderPlaceholder}
                    loadOptions={loadLicenceKeyOrderOptions}
                    defaultOptions
                    value={selectedLicenceKeyOrderOption}
                    isLoading={ordersLoading || prefillLoading}
                    isDisabled={ordersLoading}
                    onChange={(value) =>
                      handleLicenceKeyOrderChange((value as Option | null) ?? null)
                    }
                  />

                  {!licenceKeyForm.order_id ? (
                    <WaitingForOrderState message="Select a PO number to load the linked license key details and continue with the certificate form." />
                  ) : null}

                  {prefillLoading ? (
                    <div className="flex h-24 items-center justify-center">
                      <Spinner size="3" />
                    </div>
                  ) : licenceKeyForm.order_id ? (
                  <>
                    <PrefillSummaryCard
                      title="License Key Details (Pre-filled)"
                      items={[
                        ["Software", licenceKeyForm.software_name],
                        ["Users Licensed", licenceKeyForm.number_of_users_licensed],
                        ["Valid Until", licenceKeyForm.valid_until],
                        ["SO Code", licenceKeyForm.so_code],
                      ]}
                    />

                    <SectionCard title="Certificate Details">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Date">
                          <input
                            type="date"
                            className={inputCls}
                            value={licenceKeyForm.date}
                            onChange={(e) => setLicenceKeyField("date", e.target.value)}
                          />
                        </Field>
                        <Field label="Client Name">
                          <input
                            className={inputCls}
                            value={licenceKeyForm.client_name}
                            onChange={(e) => setLicenceKeyField("client_name", e.target.value)}
                          />
                        </Field>
                        <Field label="Contact Email">
                          <input
                            type="email"
                            className={inputCls}
                            value={licenceKeyForm.contact_email}
                            onChange={(e) => setLicenceKeyField("contact_email", e.target.value)}
                          />
                        </Field>
                        <Field label="Phone Number">
                          <input
                            className={inputCls}
                            value={licenceKeyForm.phone_number}
                            onChange={(e) => setLicenceKeyField("phone_number", e.target.value)}
                          />
                        </Field>
                        <Field label="SO Code">
                          <input
                            className={`${inputCls} bg-neutral-100 font-medium text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200`}
                            value={licenceKeyForm.so_code}
                            readOnly
                          />
                        </Field>
                      </div>

                      <div className="mt-4">
                        <Field label="Address">
                          <textarea
                            rows={3}
                            className={`${inputCls} resize-none`}
                            value={licenceKeyForm.address}
                            onChange={(e) => setLicenceKeyField("address", e.target.value)}
                          />
                        </Field>
                      </div>
                    </SectionCard>

                    <SectionCard title="License Information">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="License Key">
                          <input
                            className={`${inputCls} bg-white font-mono text-xs dark:bg-neutral-900`}
                            value={licenceKeyForm.license_key}
                            readOnly
                          />
                        </Field>
                        <Field label="End Client Word">
                          <input
                            className={inputCls}
                            value={licenceKeyForm.end_client_first_word}
                            onChange={(e) =>
                              setLicenceKeyField("end_client_first_word", e.target.value)
                            }
                          />
                        </Field>
                      </div>
                    </SectionCard>
                  </>
                  ) : null}
                </div>
              ) : null}

              {selectedType?.value === "warranty" ? (
                <div className="flex flex-col gap-4">
                  <AsyncSelect
                    label="PO Number"
                    star
                    placeholder={certificateMeta.warranty.orderPlaceholder}
                    loadOptions={loadWarrantyOrderOptions}
                    defaultOptions
                    value={selectedWarrantyOrderOption}
                    isLoading={ordersLoading || prefillLoading}
                    isDisabled={ordersLoading}
                    onChange={(value) => handleWarrantyOrderChange((value as Option | null) ?? null)}
                  />

                  {!warrantyForm.order_id ? (
                    <WaitingForOrderState message="Select a PO number to load project and equipment details for the warranty certificate." />
                  ) : null}

                  {prefillLoading ? (
                    <div className="flex h-24 items-center justify-center">
                      <Spinner size="3" />
                    </div>
                  ) : warrantyForm.order_id ? (
                  <>
                    <PrefillSummaryCard
                      title="Warranty Details (Pre-filled)"
                      items={[
                        ["Project", warrantyForm.project_name],
                        ["Company", warrantyForm.company_name],
                        ["State / City", [warrantyForm.state, warrantyForm.city].filter(Boolean).join(", ")],
                        ["AC Capacity", warrantyForm.ac_capacity ? `${warrantyForm.ac_capacity} kWp` : "-"],
                        ["DC Capacity", warrantyForm.dc_capacity ? `${warrantyForm.dc_capacity} kWp` : "-"],
                        ["EPC", warrantyForm.epc],
                        ["SO Code", warrantyForm.so_code],
                        ["PO Number", warrantyForm.purchase_order_no],
                      ]}
                    />

                    <SectionCard title="Certificate Details">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Delivery Date">
                          <input
                            type="date"
                            className={inputCls}
                            value={warrantyForm.delivery_date}
                            onChange={(e) => setWarrantyField("delivery_date", e.target.value)}
                          />
                        </Field>
                        <Field label="Customer Name">
                          <input
                            className={inputCls}
                            value={warrantyForm.customer_name}
                            onChange={(e) => setWarrantyField("customer_name", e.target.value)}
                          />
                        </Field>
                        <Field label="Warranty Years">
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            className={inputCls}
                            value={warrantyForm.warranty_years}
                            onChange={(e) =>
                              setWarrantyField(
                                "warranty_years",
                                e.target.value === "" ? "" : Number(e.target.value),
                              )
                            }
                          />
                        </Field>
                        <Field label="Purchase Order No.">
                          <input
                            className={inputCls}
                            value={warrantyForm.purchase_order_no}
                            onChange={(e) => setWarrantyField("purchase_order_no", e.target.value)}
                          />
                        </Field>
                        <Field label="SO Code">
                          <input
                            className={`${inputCls} bg-neutral-100 font-medium text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200`}
                            value={warrantyForm.so_code}
                            readOnly
                          />
                        </Field>
                      </div>
                    </SectionCard>

                    <SectionCard
                      title="Equipment Details"
                      description="Order selection updates these rows using the matching prefill response."
                    >
                      {warrantyForm.equipment_details.length === 0 ? (
                        <p className="text-sm text-neutral-400 dark:text-neutral-500">
                          Select an order to load equipment details.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {warrantyForm.equipment_details.map((row, index) => (
                            <div
                              key={`${row.item_name}-${index}`}
                              className="grid grid-cols-1 gap-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800 md:grid-cols-2"
                            >
                              <Field label="Item Name">
                                <input className={inputCls} value={row.item_name} readOnly />
                              </Field>
                              <Field label="Make">
                                <input
                                  className={`${inputCls} bg-neutral-50 text-neutral-600 dark:bg-neutral-950 dark:text-neutral-300`}
                                  value={row.make}
                                  readOnly
                                />
                              </Field>
                              <Field label="Serial Number">
                                <textarea
                                  rows={2}
                                  className={`${inputCls} resize-none`}
                                  value={row.serial_number}
                                  onChange={(e) =>
                                    setWarrantyEquipmentField(index, "serial_number", e.target.value)
                                  }
                                />
                              </Field>
                              <Field label="Warranty Text">
                                <textarea
                                  rows={2}
                                  className={`${inputCls} resize-none bg-neutral-50 text-neutral-600 dark:bg-neutral-950 dark:text-neutral-300`}
                                  value={row.warranty_years}
                                  readOnly
                                />
                              </Field>
                            </div>
                          ))}
                        </div>
                      )}
                    </SectionCard>
                  </>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <button
                type="button"
                onClick={resetModal}
                className="flex-1 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePreview}
                disabled={!selectedType || downloading || prefillLoading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-500 bg-white px-4 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                {downloading ? "Generating..." : "Preview PDF"}
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!selectedType || downloading || generating || prefillLoading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Award className="h-4 w-4" />
                )}
                {generating ? "Generating..." : "Generate & Upload"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPdfPreview && pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl dark:border dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-brand-500" />
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  PDF Preview
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPdfPreview(false);
                  if (pdfPreviewUrl) {
                    URL.revokeObjectURL(pdfPreviewUrl);
                    setPdfPreviewUrl(null);
                  }
                }}
                className="rounded-lg p-1 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden p-4">
              <iframe
                src={pdfPreviewUrl}
                className="h-full w-full rounded-lg border border-neutral-200 dark:border-neutral-800"
                title="PDF Preview"
              />
            </div>

            <div className="flex gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setShowPdfPreview(false);
                  if (pdfPreviewUrl) {
                    URL.revokeObjectURL(pdfPreviewUrl);
                    setPdfPreviewUrl(null);
                  }
                }}
                className="flex-1 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleDownloadFromPreview}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-500 bg-white px-4 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Award className="h-4 w-4" />
                )}
                {generating ? "Generating..." : "Generate & Upload"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showFilePreview && filePreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl dark:border dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-brand-500" />
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Certificate Preview
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowFilePreview(false);
                  setFilePreviewUrl(null);
                }}
                className="rounded-lg p-1 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden p-4">
              <iframe
                src={filePreviewUrl}
                className="h-full w-full rounded-lg border border-neutral-200 dark:border-neutral-800"
                title="Certificate Preview"
              />
            </div>

            <div className="flex gap-3 border-t border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setShowFilePreview(false);
                  setFilePreviewUrl(null);
                }}
                className="flex-1 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectCertificatesTab;
