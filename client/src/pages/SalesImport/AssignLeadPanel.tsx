import { useState, useEffect, useMemo } from "react";
import { UserPlus, X } from "lucide-react";
import SidePanel from "@/components/common/SidePanel";
import AsyncSelect from "@/components/common/AsyncSelect";
import type { Option } from "@/components/common/AsyncSelect";
import Avatar from "@/components/common/Avatar";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { loadSalesUserOptions, useUpdateLeadMutation, useLeadByIdQuery } from "@/services/operations/salesImport/api";
import type { LeadItem } from "@/services/operations/salesImport/api";

interface AssignLeadPanelProps {
  open: boolean;
  onClose: () => void;
  lead: LeadItem;
}

const AssignLeadPanel = ({ open, onClose, lead }: AssignLeadPanelProps) => {
  const [selected, setSelected] = useState<Option[]>([]);

  const { data: usersData, isLoading: isUsersLoading } = useGetUsersQuery(
    { limit: 100, department: "sales" },
    { enabled: open },
  );
  const { data: freshLead } = useLeadByIdQuery(open ? lead.id : undefined);
  const { mutateAsync: updateLead, isPending } = useUpdateLeadMutation();

  const allUsers = useMemo(() => usersData?.data ?? [], [usersData]);

  // Build Option from a user id using the fetched users list
  const resolveOption = (id: string): Option => {
    const user = allUsers.find((u) => u.id === id);
    return {
      value: id,
      label: user
        ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
        : id,
    };
  };

  // Sync assigned users from fresh lead data whenever panel opens or fresh data arrives
  useEffect(() => {
    if (!open) return;
    const source = freshLead ?? lead;
    const assignedIds = Array.isArray(source.assigned_users) ? source.assigned_users : [];
    // Wait until users are loaded so labels resolve correctly
    if (assignedIds.length > 0 && allUsers.length === 0) return;
    setSelected(assignedIds.map(resolveOption));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, freshLead, allUsers]);

  const handleRemove = (id: string) =>
    setSelected((prev) => prev.filter((o) => o.value !== id));

  const handleSave = async () => {
    await updateLead({
      id: lead.id,
      assigned_users: selected.map((o) => o.value),
    });
    onClose();
  };

  // Enrich selected options with email/designation for the preview list
  const enriched = selected.map((opt) => {
    const user = allUsers.find((u) => u.id === opt.value);
    return { ...opt, email: user?.email ?? null, designation: user?.designation ?? null };
  });

  return (
    <SidePanel open={open} onClose={onClose} title="Assign Users">
      <div className="flex flex-col gap-6">
        {/* Lead context chip */}
        <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            <UserPlus className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {lead.contact_name || "Lead"}
            </p>
            <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
              {lead.company_name || lead.designation || "No company"}
            </p>
          </div>
        </div>

        {/* AsyncSelect */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Search &amp; assign users
          </label>
          <AsyncSelect
            isMulti
            placeholder="Search by name or email..."
            loadOptions={loadSalesUserOptions}
            isLoading={isUsersLoading}
            value={selected}
            onChange={(val) => setSelected(Array.isArray(val) ? (val as Option[]) : [])}
          />
          <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            Type to search. Selected users will be assigned when you save.
          </p>
        </div>

        {/* Assigned users list */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Assigned users
              {enriched.length > 0 && (
                <span className="ml-1.5 rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  {enriched.length}
                </span>
              )}
            </p>
          </div>

          {enriched.length > 0 ? (
            <div className="space-y-2">
              {enriched.map((assignee) => (
                <div
                  key={assignee.value}
                  className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar label={assignee.label} size={34} showTooltip={false} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {assignee.label}
                      </p>
                      {assignee.email ? (
                        <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                          {assignee.email}
                        </p>
                      ) : null}
                      {assignee.designation ? (
                        <p className="truncate text-[11px] text-neutral-400 dark:text-neutral-500">
                          {assignee.designation}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(assignee.value)}
                    className="shrink-0 rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                    title="Remove"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-neutral-200 py-8 text-center dark:border-neutral-800">
              <UserPlus className="h-7 w-7 text-neutral-300 dark:text-neutral-600" />
              <p className="text-sm text-neutral-500 dark:text-neutral-400">No users assigned yet</p>
              <p className="text-xs text-neutral-400 dark:text-neutral-500">
                Search above to assign users to this lead
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => void handleSave()}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </SidePanel>
  );
};

export default AssignLeadPanel;
