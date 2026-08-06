import { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  CircleCheck,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
} from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import backdropImg from "@/assets/Profile_banner.png";
import { useGetUserByIdQuery } from "@/services/operations/userAPI";
import {formatEnumLabel } from "@/utils/userFormatters"
import { useAppSelector } from "@/store/hooks";

function getInitials(firstName?: string | null, lastName?: string | null) {
  return `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "?";
}

function SectionCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      {title && (
        <h3 className="mb-5 text-sm font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
      {children}
    </p>
  );
}

function FieldValue({ icon: Icon, children }: { icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
      {Icon && <Icon className="h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-500" />}
      <span>{children || "—"}</span>
    </div>
  );
}

function Skeleton({ w = "w-32", h = "h-4" }: { w?: string; h?: string }) {
  return <div className={`${w} ${h} animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-700`} />;
}

export default function UserProfile() {
  const { userId } = useParams();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const { data: userResponse, isLoading } = useGetUserByIdQuery(userId);
  const profile = userResponse?.data ?? null;
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.avatarUrl?.startsWith("http")) {
      setResolvedAvatarUrl(profile.avatarUrl);
      return;
    }

    setResolvedAvatarUrl(null);
  }, [profile?.avatarUrl]);

  const displayName =
    profile?.fullName ||
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    "—";
  const initials = getInitials(profile?.firstName, profile?.lastName);
  const cityState = [profile?.address?.city, profile?.address?.state].filter(Boolean).join(", ");
  const avatarSrc = profile?.avatarUrl?.startsWith("http") ? profile.avatarUrl : resolvedAvatarUrl;
  const phoneNumber = profile?.phoneNumbers?.[0] || "—";
  const fullAddress = [
    profile?.address?.street,
    profile?.address?.city,
    profile?.address?.state,
    profile?.address?.country,
    profile?.address?.zipCode,
  ]
    .filter(Boolean)
    .join(", ");

  if (userId && currentUserId && userId === currentUserId) {
    return <Navigate to="/profile" replace />;
  }

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 ">
      <div className="mx-auto flex max-w-[1120px] gap-6 px-4 py-8 sm:px-6">
        <main className="flex min-w-0 flex-1 flex-col gap-5">
          <SectionCard>
            <div className="relative -mx-6 -mt-6 mb-14 h-32 overflow-hidden rounded-t-2xl">
              <img src={backdropImg} alt="cover" loading="lazy" className="h-full w-full object-cover" />
            </div>

            <div className="absolute left-6 top-[calc(6rem-2.5rem)]">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-brand-500 text-2xl font-bold text-white shadow-xl ring-4 ring-white dark:ring-neutral-900">
                {avatarSrc ? (
                  <img src={avatarSrc} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                {isLoading ? (
                  <Skeleton w="w-44" h="h-6" />
                ) : (
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{displayName}</h2>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {profile?.designation && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                      <Briefcase className="h-3 w-3" />
                      {profile.designation}
                    </span>
                  )}
                  {cityState && (
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-400 dark:text-neutral-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {cityState}
                    </span>
                  )}
                  {profile?.roleName && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                      <Shield className="h-3 w-3" />
                      {formatEnumLabel(profile?.roleName)}
                    </span>
                  )}
                </div>
              </div>

              <div className="hidden shrink-0 items-center gap-4 sm:flex">
                {[
                  { label:"Managed By",value:profile?.managerName || "—"},
                  { label: "Department", value: formatEnumLabel(profile?.department) },
                  { label: "Email", value: profile?.email || "—" },
                  { label: "Status", value: profile?.isActive ? "Active" : "Inactive" },
                ]
                  .filter(({ label }) => !(label === "Managed By" && profile?.roleName === "super_admin"))
                  .map(({ label, value }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-center dark:border-neutral-700 dark:bg-neutral-800"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                      {label}
                    </p>
                    <p className="mt-0.5 max-w-[140px] truncate text-[13px] font-semibold text-neutral-800 dark:text-neutral-100">
                      {isLoading ? "—" : value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Personal Information">
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { label: "First Name", icon: User, value: profile?.firstName },
                { label: "Last Name", icon: User, value: profile?.lastName },
                { label: "Email", icon: Mail, value: profile?.email },
                { label: "Phone", icon: Phone, value: phoneNumber },
                { label: "Designation", icon: Briefcase, value: profile?.designation },
                { label: "Department", icon: Building2, value: formatEnumLabel(profile?.department) },
                { label: "Role", icon: Shield, value: formatEnumLabel(profile?.roleName) },
                { label: "Status", icon: CircleCheck, value: profile?.isActive ? "Active" : "Inactive" },
              ].map(({ label, icon, value }) => (
                <div key={label}>
                  <FieldLabel>{label}</FieldLabel>
                  <FieldValue icon={icon}>{isLoading ? <Skeleton /> : value || "—"}</FieldValue>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Address">
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { label: "Street", value: profile?.address?.street },
                { label: "City", value: profile?.address?.city },
                { label: "State", value: profile?.address?.state },
                { label: "Country", value: profile?.address?.country },
                { label: "Zip Code", value: profile?.address?.zipCode },
                { label: "Full Address", value: fullAddress },
              ].map(({ label, value }) => (
                <div key={label}>
                  <FieldLabel>{label}</FieldLabel>
                  <FieldValue>{isLoading ? <Skeleton /> : value || "—"}</FieldValue>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* <SectionCard title="Account Details">
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { label: "Created At", icon: CalendarDays, value: formatDate(profile?.createdAt) },
                { label: "Updated At", icon: CalendarDays, value: formatDate(profile?.updatedAt) },
                { label: "Created By", icon: User, value: profile?.createdBy },
                { label: "Updated By", icon: User, value: profile?.updatedBy },
              ].map(({ label, icon, value }) => (
                <div key={label}>
                  <FieldLabel>{label}</FieldLabel>
                  <FieldValue icon={icon}>{isLoading ? <Skeleton /> : value || "—"}</FieldValue>
                </div>
              ))}
            </div>
          </SectionCard> */}
        </main>
      </div>
    </div>
  );
}
