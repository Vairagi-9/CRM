import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  User, Shield,
  Camera, Mail, Phone, Briefcase, Edit2, Check, X, Building2,
  KeyRound,
  Bell,
  BellOff,
} from "lucide-react";
import Button from "@/components/common/Button";
import AvatarCropper from "@/components/common/AvatarCropper";
import { useAppSelector } from "@/store/hooks";
import { useGetMyProfileQuery, useGetUserByIdQuery, useToggleUserEmailSentMutation, useUpdateMyProfileMutation } from "@/services/operations/userAPI";
import { api } from "@/services/api";
import { documentEndpoints } from "@/services/endpoints";
import backdropImg from "@/assets/Profile_banner.png";
import { useResetPasswordEmailFlow } from "@/hooks/useResetPasswordEmailFlow";
import { useNavigate, useSearchParams, useParams } from "react-router-dom";
import toast from "@/components/common/toast";
import { formatEnumLabel } from "@/utils/userFormatters";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import { INDIAN_STATES_AND_UTS } from "@/utils/indianStates";

// ── helpers ───────────────────────────────────────────────────────────────────

function getInitials(firstName?: string, lastName?: string) {
  return `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "?";
}

// ── sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="relative bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm overflow-hidden">
      {title && (
        <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-5">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1">
      {children}
    </p>
  );
}

function FieldValue({ icon: Icon, children }: { icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
      {Icon && <Icon className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />}
      <span>{children || "—"}</span>
    </div>
  );
}

const DEPARTMENT_OPTIONS = [
  "Engineering",
  "Sales",
  "Operations",
  "Finance",
  "Human Resources",
  "Marketing",
  "Customer Support",
  "Administration",
  "IT",
  "Legal",
];

function EditInput({ name, value, onChange, type = "text" }: {
  name: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
}) {
  return (
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      className="w-full px-3 py-1.5 text-[14px] font-medium text-neutral-800 dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
    />
  );
}

function EditSelect({ name, value, onChange }: {
  name: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <select
      name={name}
      value={value}
      onChange={onChange}
      className="w-full px-3 py-1.5 text-[14px] font-medium text-neutral-800 dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
    >
      <option value="">Select department</option>
      {DEPARTMENT_OPTIONS.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );
}

function ReadOnlyField({ icon: Icon, value, hint }: {
  icon?: React.ElementType; value?: string | null; hint: string;
}) {
  return (
    <div
      className="flex items-center gap-2 w-full px-3 py-1.5 text-[14px] font-medium text-neutral-400 dark:text-neutral-500 bg-neutral-100 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-lg cursor-not-allowed select-none"
      title={hint}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      <span className="truncate">{value || "—"}</span>
      <span className="ml-auto text-[11px] text-neutral-400 dark:text-neutral-500 whitespace-nowrap">Cannot be changed</span>
    </div>
  );
}

// ── types ─────────────────────────────────────────────────────────────────────

interface EditForm {
  firstName: string; lastName: string; email: string; phone: string;
  designation: string; department: string;
  street: string; city: string; state: string; country: string; zipCode: string;
}

// ── main ──────────────────────────────────────────────────────────────────────

function Profile() {
  const authUser = useAppSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { userId: routeUserId } = useParams<{ userId?: string }>();
  const selectedUserId = searchParams.get("userId") ?? routeUserId ?? null;
  const isViewingOwnProfile = !selectedUserId || selectedUserId === authUser?.id;
  const { data: myProfile, isLoading: isMyProfileLoading } = useGetMyProfileQuery();
  const { data: selectedUserResponse, isLoading: isSelectedUserLoading } = useGetUserByIdQuery(
    isViewingOwnProfile ? null : selectedUserId,
  );
  const updateMutation = useUpdateMyProfileMutation();
  const toggleEmailSentMutation = useToggleUserEmailSentMutation();
  const profile = isViewingOwnProfile ? myProfile : (selectedUserResponse?.data ?? null);
  const isLoading = isViewingOwnProfile ? isMyProfileLoading : isSelectedUserLoading;
  const canResetPassword = isViewingOwnProfile && Boolean(profile?.email || authUser?.email);
  const {
    triggerResetPasswordEmail,
    isSending: isSendingResetPasswordEmail,
    resetPasswordDialog,
  } = useResetPasswordEmailFlow();

  const role = authUser?.role;
  const canEditProfile = isViewingOwnProfile;
  const canShowDepartment = role !== "super_admin" && role !== "client";

  const [editingSection, setEditingSection] = useState<string | null>(null);

  useEffect(() => {
    if (selectedUserId && authUser?.id && selectedUserId === authUser.id) {
      navigate("/profile", { replace: true });
    }
  }, [authUser?.id, navigate, selectedUserId]);

  const profileDefaults = useMemo<EditForm>(() => ({
    firstName:   profile?.firstName ?? "",
    lastName:    profile?.lastName ?? "",
    email:       profile?.email ?? "",
    phone:       profile?.phoneNumbers?.[0] ?? "",
    designation: profile?.designation ?? "",
    department:  profile?.department ?? "",
    street:      profile?.address?.street ?? "",
    city:        profile?.address?.city ?? "",
    state:       profile?.address?.state ?? "",
    country:     profile?.address?.country ?? "",
    zipCode:     profile?.address?.zipCode ?? "",
  }), [profile]);

  const [editForm, setEditForm] = useState<EditForm>(profileDefaults);

  const handleEdit   = (section: string) => { setEditForm(profileDefaults); setEditingSection(section); };
  const handleCancel = () => setEditingSection(null);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditForm((p) => ({ ...p, [name]: value }));
  };

  const loadStateOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const normalized = inputValue.trim().toLowerCase();
    const options = INDIAN_STATES_AND_UTS.map((option) => ({
      value: option.value,
      label: option.label,
    }));

    if (!normalized) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(normalized) ||
      option.value.toLowerCase().includes(normalized),
    );
  }, []);

  const handleSave = (section: string) => {
    if (!canEditProfile) return;
    const id = profile?.id ?? authUser?.id;
    if (!id) return;
    const phone = editForm.phone.trim();
    const designation = editForm.designation.trim();
    const payload = section === "personal"
      ? { firstName: editForm.firstName, lastName: editForm.lastName,
          phoneNumbers: phone ? [phone] : [],
          designation: designation || null }
      : { address: { street: editForm.street, city: editForm.city, state: editForm.state,
                     country: editForm.country, zipCode: editForm.zipCode } };
    updateMutation.mutate({ id, payload }, { onSuccess: () => setEditingSection(null) });
  };

  const handleResetPassword = () => {
    triggerResetPasswordEmail(profile?.email ?? authUser?.email ?? "");
  };

  const handleToggleDailyEmail = () => {
    if (!isViewingOwnProfile || !profile?.id || typeof profile.emailSent !== "boolean") return;
    toggleEmailSentMutation.mutate({
      id: profile.id,
      emailSent: !profile.emailSent,
    });
  };

  // ── avatar ──
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [cropSrc, setCropSrc]                 = useState<string | null>(null);
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string | null>(null);

  const avatarSrc = profile?.avatarUrl?.startsWith("http") ? profile.avatarUrl : resolvedAvatarUrl;

  useEffect(() => {
    if (profile?.avatarUrl?.startsWith("http")) setResolvedAvatarUrl(profile.avatarUrl);
  }, [profile?.avatarUrl]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canEditProfile) return;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    // Prefer a `data:` URL for the cropper preview.
    // In some production setups CSP blocks `blob:` for <img>, which shows a black cropper.
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (result) setCropSrc(result);
    };
    reader.onerror = () => {
      // fallback: still try blob URL
      setCropSrc(URL.createObjectURL(file));
    };
    reader.readAsDataURL(file);
  };

  const handleCameraClick = () => {
    if (!canEditProfile) {
      toast.error("You don't have permission to change the profile picture");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleCropDone = async (blob: Blob) => {
    const id = profile?.id ?? authUser?.id;
    if (!id) return;
    const prevCropSrc = cropSrc;
    setCropSrc(null);
    if (prevCropSrc?.startsWith("blob:")) URL.revokeObjectURL(prevCropSrc);
    try {
      setAvatarUploading(true);
      const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
      const { data: urlData } = await api.post<{ success: boolean; data: { uploadUrl: string; file_key: string } }>(
        documentEndpoints.GET_UPLOAD_URL, { file_name: file.name, file_type: file.type, file_size: file.size, usage: "avatar" }
      );
      const { uploadUrl, file_key } = urlData.data;
      await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      const { data: completeData } = await api.post<{ success: boolean; data: { id: string; file_path: string } }>(
        documentEndpoints.COMPLETE_UPLOAD, { file_name: file.name, file_type: file.type, file_size: file.size, file_key, usage: "avatar" }
      );
      const { data: downloadData } = await api.get<{ success: boolean; data: { downloadUrl: string } }>(
        documentEndpoints.GET_DOWNLOAD_URL(completeData.data.id)
      );
      updateMutation.mutate({ id, payload: { avatarUrl: downloadData.data.downloadUrl } });
    } catch { /* surfaced by mutation */ } finally { setAvatarUploading(false); }
  };

  const isSaving    = updateMutation.isPending || avatarUploading;
  const displayName = profile ? `${profile.firstName} ${profile.lastName}`
                    : authUser ? `${authUser.firstName} ${authUser.lastName}` : "—";
  const initials    = profile ? getInitials(profile.firstName, profile.lastName)
                    : authUser ? getInitials(authUser.firstName, authUser.lastName) : "?";
  // const cityState   = [profile?.address?.city, profile?.address?.state].filter(Boolean).join(", ");

  // ── skeleton ──
  const Skeleton = ({ w = "w-32", h = "h-4" }: { w?: string; h?: string }) => (
    <div className={`${w} ${h} rounded-lg bg-neutral-200 dark:bg-neutral-700 animate-pulse`} />
  );

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 md:mt-0">
      {resetPasswordDialog}
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 flex gap-6">

        <main className="flex-1 flex flex-col gap-5 min-w-0">

          {/* Hero Card */}
          <SectionCard>
            {/* Cover Image */}
            <div className="relative -mx-6 -mt-6 h-32 rounded-t-2xl overflow-hidden mb-14">
              <img src={backdropImg} alt="cover" loading="lazy" className="w-full h-full object-cover" />
              <div className="absolute " />
            </div>

            {/* Avatar — overlaps cover */}
            <div className="absolute top-[calc(6rem-2.5rem)] left-6">
              <div className="relative w-20 h-20">
                <div className="w-20 h-20 rounded-2xl bg-brand-500 flex items-center justify-center text-2xl font-bold text-white overflow-hidden shadow-xl ring-4 ring-white dark:ring-neutral-900">
                  {avatarSrc
                    ? <img src={avatarSrc} alt={displayName} className="w-full h-full object-cover" />
                    : initials}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                <button
                  onClick={handleCameraClick}
                  disabled={isSaving}
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg flex items-center justify-center shadow-md hover:bg-neutral-50 dark:hover:bg-neutral-700 transition disabled:opacity-50"
                >
                  {avatarUploading
                    ? <span className="w-3.5 h-3.5 border-2 border-neutral-400 border-t-transparent rounded-full animate-spin" />
                    : <Camera className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />}
                </button>
              </div>
            </div>

            {canEditProfile && cropSrc && (
              <AvatarCropper imageSrc={cropSrc} onDone={handleCropDone}
                onCancel={() => {
                  if (cropSrc.startsWith("blob:")) URL.revokeObjectURL(cropSrc);
                  setCropSrc(null);
                }} />
            )}

            {/* Name + badges */}
            <div className="flex items-start justify-between gap-4">
              <div>
                {isLoading
                  ? <Skeleton w="w-44" h="h-6" />
                  : <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{displayName}</h2>}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {profile?.designation && (
                    <span className="inline-flex items-center gap-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs font-semibold px-2.5 py-1 rounded-full">
                      <Briefcase className="w-3 h-3" />{profile.designation}
                    </span>
                  )}
                  {isViewingOwnProfile && (
                    <button
                      type="button"
                      onClick={handleToggleDailyEmail}
                      disabled={isLoading || toggleEmailSentMutation.isPending || !profile?.id}
                      title={profile?.emailSent ? "Disable daily email" : "Enable daily email"}
                      className={`inline-flex items-center justify-center rounded-full px-2.5 py-1 transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        profile?.emailSent
                          ? "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50"
                          : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                      }`}
                    >
                      {profile?.emailSent ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                    </button>
                  )}
                
                  {profile?.roleName && (
                    <span className="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-xs font-semibold px-2.5 py-1 rounded-full">
                      <Shield className="w-3 h-3" />{formatEnumLabel(profile?.roleName)}
                    </span>
                  )}
                </div>
              </div>

              {/* Quick stats */}
              <div className="hidden sm:flex items-center gap-4 shrink-0">
                {canResetPassword && (
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={isSendingResetPasswordEmail}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-[13px] font-semibold text-brand-700 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{isSendingResetPasswordEmail ? "Sending..." : "Reset Password"}</span>
                  </button>
                )}
                {[
                  { label: "Managed By", value: profile?.managerName },
                  ...(canShowDepartment ? [{ label: "Department", value: formatEnumLabel(profile?.department) }] : []),
                  { label: "Email",      value: profile?.email },
                ]
                  .filter(({ label }) => !(label === "Managed By" && (profile?.roleName === "super_admin" || authUser?.role === "super_admin")))
                  .map(({ label, value }) => (
                  <div key={label} className="text-center px-4 py-2 bg-neutral-50 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                    <p className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">{label}</p>
                    <p className="text-[13px] font-semibold text-neutral-800 dark:text-neutral-100 mt-0.5 max-w-[140px] truncate">
                      {isLoading ? "—" : value || "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Personal Information */}
          <SectionCard title="Personal Information">
            <div className="flex gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 flex-1 min-w-0">
                {[
                  { label: "First Name",  name: "firstName",   icon: User,      value: profile?.firstName },
                  { label: "Last Name",   name: "lastName",    icon: User,      value: profile?.lastName },
                  { label: "Email",       name: "email",       icon: Mail,      value: profile?.email,      readOnly: true,  readOnlyHint: "Email cannot be changed. Contact your administrator." },
                  { label: "Phone",       name: "phone",       icon: Phone,     value: profile?.phoneNumbers?.[0] },
                  { label: "Designation", name: "designation", icon: Briefcase, value: profile?.designation },
                  ...(canShowDepartment
                    ? [{ label: "Department",  name: "department",  icon: Building2, value: formatEnumLabel(profile?.department), readOnly: true,  readOnlyHint: "Department is assigned by your administrator and cannot be changed here." }]
                    : []),
                  ...((profile?.roleName === "super_admin" || authUser?.role === "super_admin")
                    ? []
                    : [{ label: "Managed By",  name: "managerName", icon: User, value: profile?.managerName, readOnly: true,  readOnlyHint: "Manager is assigned by your administrator and cannot be changed here." }]),
                ].map(({ label, name, icon, value, readOnly, readOnlyHint }) => (
                  <div key={name}>
                    <FieldLabel>{label}</FieldLabel>
                    {editingSection === "personal"
                      ? readOnly
                        ? <ReadOnlyField icon={icon} value={value} hint={readOnlyHint!} />
                        : name === "department"
                          ? <EditSelect name={name} value={editForm[name as keyof EditForm]} onChange={handleChange} />
                          : <EditInput name={name} value={editForm[name as keyof EditForm]} onChange={handleChange} />
                      : <FieldValue icon={icon}>{isLoading ? <Skeleton /> : value || "—"}</FieldValue>}
                  </div>
                ))}
              </div>

              <div className="shrink-0 flex flex-col gap-2 ml-2">
                {editingSection === "personal" ? (
                  <>
                    <Button onClick={() => handleSave("personal")} variant="primary" size="sm" disabled={isSaving} loading={isSaving} className="gap-1.5">
                      <Check className="w-3.5 h-3.5" /> Save
                    </Button>
                    <Button onClick={handleCancel} variant="danger" size="sm" disabled={isSaving} className="gap-1.5">
                      <X className="w-3.5 h-3.5" /> Cancel
                    </Button>
                  </>
                ) : canEditProfile ? (
                  <Button onClick={() => handleEdit("personal")} variant="outline" size="sm" className="gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </Button>
                ) : null}
              </div>
            </div>
          </SectionCard>

          {/* Address */}
          <SectionCard title="Address">
            <div className="flex gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 flex-1 min-w-0">
                {[
                  { label: "Street",   name: "street",  value: profile?.address?.street },
                  { label: "City",     name: "city",    value: profile?.address?.city },
                  { label: "State",    name: "state",   value: profile?.address?.state },
                  { label: "Country",  name: "country", value: profile?.address?.country },
                  { label: "Zip Code", name: "zipCode", value: profile?.address?.zipCode },
                ].map(({ label, name, value }) => (
                  <div key={name}>
                    <FieldLabel>{label}</FieldLabel>
                    {editingSection === "address"
                      ? name === "state"
                        ? (
                          <AsyncSelect
                            placeholder="Search and select state"
                            value={
                              editForm.state
                                ? {
                                    value: editForm.state,
                                    label: INDIAN_STATES_AND_UTS.find((state) => state.value === editForm.state)?.label ?? editForm.state,
                                  }
                                : null
                            }
                            loadOptions={loadStateOptions}
                            isClearable
                            onChange={(selected) => {
                              const option = (selected as Option | null) ?? null;
                              setEditForm((previous) => ({ ...previous, state: option?.value ?? "" }));
                            }}
                          />
                        )
                        : <EditInput name={name} value={editForm[name as keyof EditForm]} onChange={handleChange} />
                      : <FieldValue>{isLoading ? <Skeleton /> : value || "—"}</FieldValue>}
                  </div>
                ))}
              </div>

              <div className="shrink-0 flex flex-col gap-2 ml-2">
                {editingSection === "address" ? (
                  <>
                    <Button onClick={() => handleSave("address")} variant="primary" size="sm" disabled={isSaving} loading={isSaving} className="gap-1.5">
                      <Check className="w-3.5 h-3.5" /> Save
                    </Button>
                    <Button onClick={handleCancel} variant="danger" size="sm" disabled={isSaving} className="gap-1.5">
                      <X className="w-3.5 h-3.5" /> Cancel
                    </Button>
                  </>
                ) : canEditProfile ? (
                  <Button onClick={() => handleEdit("address")} variant="outline" size="sm" className="gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </Button>
                ) : null}
              </div>
            </div>
          </SectionCard>

        </main>
      </div>
    </div>
  );
}

export default Profile;
