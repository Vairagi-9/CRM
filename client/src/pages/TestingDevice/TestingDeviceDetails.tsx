import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Clock3, Pencil, Save, Trash2, UserRound } from "lucide-react";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Input from "@/components/common/Input";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import SidePanel from "@/components/common/SidePanel";
import {
  TESTING_DEVICE_STATUSES,
  loadUserOptions,
  loadProjectOptions,
  getProjectById,
  useDeleteTestingDeviceMutation,
  useGetTestingDeviceByIdQuery,
  useUpdateTestingDeviceMutation,
  type RawTestingDevice,
} from "@/services/operations/testingDevice/api";
import { useAppSelector } from "@/store/hooks";
import { canDeleteTestingDevice, canReadTestingModule, canUpdateTestingDevice } from "./permissions";
import { formatTestingStatusLabel } from "./statusUi";

function DetailCard({
  icon,
  label,
  value,
  subValue,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-50 text-neutral-600 dark:bg-neutral-dark-200 dark:text-neutral-dark-900">
          {icon}
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-dark-700">{label}</p>
          <p className="mt-1 text-[13px] font-medium text-neutral-900 dark:text-neutral-dark-950">{value}</p>
          {subValue && <p className="mt-0.5 text-[12px] text-neutral-500 dark:text-neutral-dark-700">{subValue}</p>}
        </div>
      </div>
    </div>
  );
}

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

const emptyForm: EditForm = {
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

const STATUS_BADGE: Record<string, string> = {
  in_production:
    "inline-flex items-center rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 ring-1 ring-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  panel_ready:
    "inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  testing_in_progress:
    "inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  testing_completed:
    "inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type StatusHistoryItem = {
  from?: string | null;
  to?: string | null;
  changed_at?: string | null;
  changed_by?: string | null;
  changed_by_name?: string | null;
};

function normalizeStatusHistory(value: unknown): StatusHistoryItem[] {
  if (!value) return [];
  if (Array.isArray(value)) return value as StatusHistoryItem[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as StatusHistoryItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export default function TestingDeviceDetails() {
  const { testingDeviceId } = useParams();
  const navigate = useNavigate();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const canReadTesting = canReadTestingModule(currentUserRole, permissions);
  const canUpdateTesting = canUpdateTestingDevice(currentUserRole, permissions);
  const canDeleteTesting = canDeleteTestingDevice(currentUserRole, permissions);
  const { data, isLoading } = useGetTestingDeviceByIdQuery(testingDeviceId);
  const item = (data?.data ?? null) as RawTestingDevice | null;

  const updateMutation = useUpdateTestingDeviceMutation();
  const deleteMutation = useDeleteTestingDeviceMutation();
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState<EditForm>(emptyForm);

  const statusOptions: Option[] = useMemo(
    () => TESTING_DEVICE_STATUSES.map((s) => ({ value: s, label: formatTestingStatusLabel(s) })),
    [],
  );

  const createdAt = useMemo(() => {
    if (!item?.created_at) return "—";
    return new Date(item.created_at).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }, [item]);

  const updatedAt = useMemo(() => {
    if (!item?.updated_at) return "—";
    return new Date(item.updated_at).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }, [item]);

  const statusHistory = useMemo(() => normalizeStatusHistory(item?.status_history), [item?.status_history]);
  const statusHistoryOldestFirst = useMemo(() => {
    if (!item) return [];
    const sortedHistory = [...statusHistory].sort((a, b) => {
      const at = a.changed_at ? new Date(a.changed_at).getTime() : 0;
      const bt = b.changed_at ? new Date(b.changed_at).getTime() : 0;
      return at - bt;
    });
    const firstEntry = sortedHistory[0];
    const alreadyHasInitialEntry = firstEntry && firstEntry.from == null;

    if (alreadyHasInitialEntry) return sortedHistory;

    const initialStatus = firstEntry?.from ?? item.status;
    if (!initialStatus) return sortedHistory;

    return [
      {
        from: null,
        to: initialStatus,
        changed_at: item.created_at,
        changed_by: item.created_by,
        changed_by_name: item.created_by_name,
      },
      ...sortedHistory,
    ];
  }, [item, statusHistory]);

  const handleSave = async () => {
    if (!canUpdateTesting || !testingDeviceId) return;
    const device = form.deviceOption?.value === "other" ? form.customDevice.trim() : form.deviceOption?.value ?? "";
    const rsNo = form.rsNoOption?.value === "other" ? form.customRsNo.trim() : form.rsNoOption?.value ?? "";
    const type = form.typeOption?.value === "other" ? form.customType.trim() : form.typeOption?.value ?? "";
    try {
      await updateMutation.mutateAsync({
        id: testingDeviceId,
        payload: {
          project_id: form.project?.value?.trim() || undefined,
          type: type || undefined,
          device: device || undefined,
          rs_no: rsNo || undefined,
          serial_number: form.serial_number.trim() || undefined,
          imei_number: form.imei_number.trim() || undefined,
          mac_no: form.mac_no.trim() || undefined,
          router_no: form.router_no.trim() || undefined,
          sim_number: form.sim_number.trim() || undefined,
          status: form.statusOption?.value || undefined,
          tested_by: form.testedByOption?.value || undefined,
        },
      });
      setShowEditPanel(false);
    } catch {
      // errors are toasted in the mutation
    }
  };

  const filterOptions = (opts: Option[], q: string) => {
    const lq = q.trim().toLowerCase();
    return lq ? opts.filter((o) => o.label.toLowerCase().includes(lq)) : opts;
  };

  return (
    <div className="min-h-full bg-neutral-50 dark:bg-neutral-dark-50">
      <div className="mx-auto max-w-12xl space-y-4">
        {!canReadTesting ? (
          <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-8 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            <h1 className="text-2xl font-semibold tracking-tight">Testing Device Details</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              You do not have permission to view testing device details.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Link
                    to="/TestingDevice"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-600 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-neutral-dark-300 dark:bg-neutral-900 dark:text-neutral-dark-900 dark:hover:border-brand-700 dark:hover:text-brand-300"
                    aria-label="Back to list"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <div className="min-w-0">
                    <h1 className="truncate text-[22px] font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950">
                      Testing Device Details
                    </h1>
                    <p className="mt-0.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:text-neutral-dark-700">
                      {item?.device || "—"}
                    </p>
                  </div>
                </div>

                {item && (canUpdateTesting || canDeleteTesting) ? (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {canUpdateTesting ? (
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-10 rounded-lg px-3 text-[13px]"
                        onClick={() => {
                          setForm(makeFormFromItem(item));
                          setShowEditPanel(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </Button>
                    ) : null}
                    {canDeleteTesting ? (
                      <Button
                        type="button"
                        variant="danger"
                        className="h-10 rounded-lg px-3 text-[13px]"
                        onClick={() => setDeleteOpen(true)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {isLoading && (
                <div className="space-y-4">
                  <div className="h-7 w-2/3 rounded-lg bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                  <div className="h-4 w-1/3 rounded-lg bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="h-24 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                    <div className="h-24 rounded-xl bg-neutral-200/60 dark:bg-neutral-dark-300/30" />
                  </div>
                </div>
              )}

              {!isLoading && !item && (
                <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:text-neutral-dark-700">
                  Testing device not found.
                </div>
              )}

              {!isLoading && item && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* {item.project_name ? (
                      <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-900 dark:ring-neutral-dark-300">
                        {item.project_name}
                      </span>
                    ) : null} */}
                    <span
                      className={
                        STATUS_BADGE[item.status ?? ""] ??
                        "inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-700 dark:ring-neutral-dark-300"
                      }
                    >
                      {formatTestingStatusLabel(item.status)}
                    </span>
                  </div>

                  <section className="grid gap-3 md:grid-cols-2">
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="Project" value={item.project_name || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="EPC" value={item.epc || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="Type" value={item.type || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="Device" value={item.device || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="RS No" value={item.rs_no || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="Serial Number" value={item.serial_number || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="IMEI Number" value={item.imei_number || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="MAC No" value={item.mac_no || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="Router No" value={item.router_no || "—"} />
                    <DetailCard icon={<Building2 className="h-5 w-5" />} label="SIM Number" value={item.sim_number || "—"} />
                    <DetailCard icon={<UserRound className="h-5 w-5" />} label="Tested By" value={item.tested_by_name || item.tested_by || "—"} />
                    <DetailCard icon={<UserRound className="h-5 w-5" />} label="Created By" value={item.created_by_name || item.created_by || "—"} />
                    <DetailCard icon={<UserRound className="h-5 w-5" />} label="Updated By" value={item.updated_by_name || item.updated_by || "—"} />
                    <DetailCard icon={<CalendarDays className="h-5 w-5" />} label="Created At" value={createdAt} />
                    <DetailCard icon={<CalendarDays className="h-5 w-5" />} label="Updated At" value={updatedAt} />
                  </section>

                  {statusHistoryOldestFirst.length > 0 && (
                    <section className="space-y-2.5">
                      <div className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900 dark:text-neutral-dark-950 ">
                        <Clock3 className="h-4.5 w-4.5 opacity-70" />
                        Status History
                      </div>
                      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-900">
                        <div className="grid min-w-[520px] grid-cols-[1fr_1fr_1.2fr] gap-3 border-b border-neutral-200 bg-neutral-50 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-900 dark:text-neutral-dark-700">
                          <div>Status</div>
                          <div>Changed By</div>
                          <div>Timestamp</div>
                        </div>
                        <div className="max-h-[280px] overflow-auto">
                          <div className="min-w-[520px] divide-y divide-neutral-200 dark:divide-neutral-dark-300">
                            {statusHistoryOldestFirst.map((h, idx) => {
                              const changedBy = h.changed_by_name || h.changed_by || "—";
                              const when = formatDateTime(h.changed_at);
                              const fromStatus = h.from ?? null;
                              const toStatus = h.to ?? null;
                              return (
                                <div
                                  key={`${h.changed_at ?? "na"}-${idx}`}
                                  className="grid grid-cols-[1fr_1fr_1.2fr] gap-3 px-3 py-2.5 text-[12px] text-neutral-700 dark:text-neutral-dark-900"
                                >
                                  <div className="flex flex-wrap items-center gap-1">
                                    {fromStatus ? (
                                      <>
                                        <span className={STATUS_BADGE[fromStatus] ?? "text-[10px] font-semibold text-neutral-500"}>
                                          {formatTestingStatusLabel(fromStatus)}
                                        </span>
                                        <ArrowRight className="h-3 w-3 flex-shrink-0 text-neutral-400" />
                                      </>
                                    ) : null}
                                    <span className={STATUS_BADGE[toStatus ?? ""] ?? "text-[10px] font-semibold text-neutral-500"}>
                                      {formatTestingStatusLabel(toStatus)}
                                    </span>
                                  </div>
                                  <div className="break-words font-medium">{changedBy}</div>
                                  <div className="text-neutral-500 dark:text-neutral-dark-700">{when}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteOpen(false);
          }
        }}
        title="Delete testing device?"
        message="This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!testingDeviceId) return;
          deleteMutation.mutate(testingDeviceId, {
            onSuccess: () => {
              setDeleteOpen(false);
              navigate("/TestingDevice");
            },
          });
        }}
      />

      <SidePanel
        open={canUpdateTesting && showEditPanel}
        title="Edit Testing Device"
        onClose={() => setShowEditPanel(false)}
      >
        <div className="flex flex-col gap-3">
          <AsyncSelect
            label="Project"
            placeholder="Search project…"
            loadOptions={loadProjectOptions}
            value={form.project}
            onChange={async (v) => {
              const next = (v as Option) ?? null;
              setForm((p) => ({ ...p, project: next, projectEpc: "" }));
              if (next?.value) {
                try {
                  const project = await getProjectById(next.value);
                  setForm((p) => ({ ...p, project: next, projectEpc: (project?.epc ?? "") as string }));
                } catch { /* ignore */ }
              }
            }}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          {form.project?.value && (
            <Input label="EPC" placeholder="—" value={form.projectEpc} disabled />
          )}

          <AsyncSelect
            label="Type"
            placeholder="Select type…"
            loadOptions={(q) => Promise.resolve(filterOptions(TYPE_OPTIONS, q))}
            value={form.typeOption}
            onChange={(v) => setForm((p) => ({ ...p, typeOption: (v as Option) ?? null, customType: "" }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
          {form.typeOption?.value === "other" && (
            <Input
              label="Type (Other)"
              placeholder="Enter type"
              value={form.customType}
              onChange={(e) => setForm((p) => ({ ...p, customType: e.target.value }))}
            />
          )}

          <div className="flex flex-col gap-1">
            <AsyncSelect
              label="Device"
              placeholder="DCU-1"
              loadOptions={(q) => Promise.resolve(filterOptions(DEVICE_OPTIONS, q))}
              value={form.deviceOption}
              onChange={(v) => setForm((p) => ({ ...p, deviceOption: (v as Option) ?? null, customDevice: "" }))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
            {form.deviceOption?.value === "other" && (
              <Input
                placeholder="Enter device name"
                value={form.customDevice}
                onChange={(e) => setForm((p) => ({ ...p, customDevice: e.target.value }))}
              />
            )}
          </div>

          <div className="flex flex-col gap-1">
            <AsyncSelect
              label="RS No"
              placeholder="Select RS…"
              loadOptions={(q) => Promise.resolve(filterOptions(RS_NO_OPTIONS, q))}
              value={form.rsNoOption}
              onChange={(v) => setForm((p) => ({ ...p, rsNoOption: (v as Option) ?? null, customRsNo: "" }))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
            />
            {form.rsNoOption?.value === "other" && (
              <Input
                placeholder="Enter RS number"
                value={form.customRsNo}
                onChange={(e) => setForm((p) => ({ ...p, customRsNo: e.target.value }))}
              />
            )}
          </div>

          <Input
            label="Serial Number"
            value={form.serial_number}
            onChange={(e) => setForm((p) => ({ ...p, serial_number: e.target.value }))}
          />
          <Input
            label="IMEI Number"
            value={form.imei_number}
            onChange={(e) => setForm((p) => ({ ...p, imei_number: e.target.value }))}
          />
          <Input
            label="MAC No"
            value={form.mac_no}
            onChange={(e) => setForm((p) => ({ ...p, mac_no: e.target.value }))}
          />
          <Input
            label="Router No"
            value={form.router_no}
            onChange={(e) => setForm((p) => ({ ...p, router_no: e.target.value }))}
          />
          <Input
            label="SIM Number"
            value={form.sim_number}
            onChange={(e) => setForm((p) => ({ ...p, sim_number: e.target.value }))}
          />

          <AsyncSelect
            label="Status"
            placeholder="Select status…"
            loadOptions={(q) => Promise.resolve(filterOptions(statusOptions, q))}
            value={form.statusOption}
            onChange={(v) => setForm((p) => ({ ...p, statusOption: (v as Option) ?? null }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          <AsyncSelect
            label="Tested By"
            placeholder="Search user…"
            loadOptions={loadUserOptions}
            value={form.testedByOption}
            onChange={(v) => setForm((p) => ({ ...p, testedByOption: (v as Option) ?? null }))}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setShowEditPanel(false)}>Cancel</Button>
            <Button onClick={handleSave} loading={updateMutation.isPending}>
              <span className="flex items-center gap-2"><Save className="h-4 w-4" />Save</span>
            </Button>
          </div>
        </div>
      </SidePanel>
    </div>
  );
}
