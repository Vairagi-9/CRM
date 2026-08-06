import React from "react";
import { Link } from "react-router-dom";
import { Bell, BellOff, Mail, Pencil, Power, Trash2 } from "lucide-react";
import { actionHandlers } from "./actionHandlersStore";

interface StatusParams { value: boolean }
interface EmailSentParams { value: boolean }
interface PermissionsParams { value: number }
interface NameParams { value: string; data?: { id: string } }
interface ManagerParams { value: string; data?: { managerId?: string | null } }
interface CreatedByParams { value: string; data?: { createdById?: string | null } }
interface UpdatedByParams { value: string; data?: { updatedById?: string | null } }

interface ActionParams {
  data?: { id: string; isActive: boolean; email: string; emailSent: boolean };
  context?: {
    canEdit: boolean;
    canDelete: boolean;
    resendCooldowns?: Record<string, number>;
    currentTime?: number;
    resendingEmail?: string | null;
  };
}

const getCooldownLabel = (msRemaining: number) => {
  const totalMinutes = Math.max(1, Math.ceil(msRemaining / (60 * 1000)));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m left`;
  if (hours > 0) return `${hours}h left`;
  return `${minutes}m left`;
};

export const NameCellRenderer: React.FC<NameParams> = ({ value, data }) =>
  data?.id ? (
    <Link
      to={`/profile?userId=${data.id}`}
      className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-brand-600 hover:underline"
    >
      {value}
    </Link>
  ) : (
    <span>{value}</span>
  );

export const ManagerCellRenderer: React.FC<ManagerParams> = ({ value, data }) =>
  data?.managerId ? (
    <Link
      to={`/profile?userId=${data.managerId}`}
      className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-brand-600 hover:underline"
    >
      {value}
    </Link>
  ) : (
    <span>{value}</span>
  );

export const CreatedByCellRenderer: React.FC<CreatedByParams> = ({ value, data }) =>
  data?.createdById ? (
    <Link
      to={`/profile?userId=${data.createdById}`}
      className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-brand-600 hover:underline"
    >
      {value}
    </Link>
  ) : (
    <span>{value}</span>
  );

export const UpdatedByCellRenderer: React.FC<UpdatedByParams> = ({ value, data }) =>
  data?.updatedById ? (
    <Link
      to={`/profile?userId=${data.updatedById}`}
      className="font-medium text-neutral-800 dark:text-neutral-200 hover:text-brand-600 hover:underline"
    >
      {value}
    </Link>
  ) : (
    <span>{value}</span>
  );

export const StatusCellRenderer: React.FC<StatusParams> = ({ value }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
    value
      ? "text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/30"
      : "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30"
  }`}>
    {value ? "Active" : "Inactive"}
  </span>
);

export const EmailSentCellRenderer: React.FC<EmailSentParams> = ({ value }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
    value
      ? "text-blue-700 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30"
      : "text-neutral-700 bg-neutral-100 dark:text-neutral-300 dark:bg-neutral-800"
  }`}>
    {value ? "Enabled" : "Disabled"}
  </span>
);

export const PermissionsCellRenderer: React.FC<PermissionsParams> = ({ value }) =>
  value > 0 ? (
    <span className="inline-flex items-center px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full text-xs font-medium">
      {value} permissions
    </span>
  ) : (
    <span className="text-neutral-400 text-xs">No permissions</span>
  );

export const ActionCellRenderer: React.FC<ActionParams> = ({ data, context }) => {
  const canEdit = context?.canEdit   ?? false;
  const canDelete = context?.canDelete ?? false;
  const id = data?.id ?? "";
  const active = data?.isActive ?? false;
  const email = data?.email ?? "";
  const emailSent = data?.emailSent ?? false;
  const currentTime = context?.currentTime ?? 0;
  const cooldownUntil = email ? context?.resendCooldowns?.[email] ?? 0 : 0;
  const msRemaining = Math.max(0, cooldownUntil - currentTime);
  const isCoolingDown = msRemaining > 0;
  const isSending = Boolean(email) && context?.resendingEmail === email;
  const resendDisabled = isCoolingDown || isSending;
  const resendTitle = isSending
    ? "Sending verification mail"
    : isCoolingDown
      ? `Resend available in ${getCooldownLabel(msRemaining)}`
      : "Resend verification";

  if (!canEdit && !canDelete) return null;

  return (
    <div className="flex items-center gap-1 h-full">
      {canEdit && (
        <button
          onClick={() => actionHandlers.onEdit(id)}
          title="Edit"
          className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-600/10 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {canEdit && (
        <button
          onClick={() => actionHandlers.onToggle(id, active)}
          title={active ? "Deactivate" : "Activate"}
          className={`p-1.5 rounded-lg transition-colors ${
            active
              ? "text-green-600 hover:bg-green-50 dark:hover:bg-green-600/10"
              : "text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          }`}
        >
          <Power className="h-3.5 w-3.5" />
        </button>
      )}
      {canEdit && !active && (
        <button
          onClick={() => actionHandlers.onResend(id, email)}
          title={resendTitle}
          disabled={resendDisabled}
          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-600/10 transition-colors disabled:cursor-not-allowed disabled:text-neutral-400 disabled:hover:bg-transparent"
        >
          <Mail className="h-3.5 w-3.5" />
        </button>
      )}
      {canEdit && (
        <button
          onClick={() => actionHandlers.onToggleEmailSent(id, emailSent)}
          title={emailSent ? "Disable daily email" : "Enable daily email"}
          className={`p-1.5 rounded-lg transition-colors ${
            emailSent
              ? "text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-600/10"
              : "text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600/10"
          }`}
        >
          {emailSent ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
        </button>
      )}
      {canDelete && (
        <button
          onClick={() => actionHandlers.onDeleteConfirm(id)}
          title="Delete"
          className="p-1.5 rounded-lg text-red-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
