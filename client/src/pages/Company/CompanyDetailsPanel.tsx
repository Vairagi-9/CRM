import Button from "@/components/common/Button";
import Skeleton from "@/components/common/Skeleton";
import { Link, useNavigate } from "react-router-dom";
import {
  formatCompanyLocation,
  useResolvedCompanyLogo,
  useGetCompanyByIdQuery,
  useGetCompanyLinkedProjectsQuery,
  useGetCompanyProjectSummaryQuery,
} from "@/services/operations/company/api";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  FolderKanban,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  BriefcaseBusiness,
  CircleCheckBig,
  LoaderCircle,
  PlayCircle,
  Trash2,
  UserRound,
} from "lucide-react";

type Props = {
  companyId?: string | null;
  onEdit?: (companyId: string) => void;
  onDelete?: (companyId: string) => void;
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatDateTime = (value?: string | null, emptyLabel = "—") => {
  if (!value) return emptyLabel;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return emptyLabel;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const normalizeWebsite = (value?: string | null) => {
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
};

const getStageBadgeClass = (stage?: string | null) => {
  const normalizedStage = stage?.trim().toLowerCase();

  if (normalizedStage?.includes("complete")) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200";
  }

  if (normalizedStage?.includes("progress") || normalizedStage?.includes("run")) {
    return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200";
  }

  return "bg-neutral-100 text-neutral-700 ring-1 ring-inset ring-neutral-200";
};

const StatCard = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
}) => (
  <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{value}</p>
      </div>
    </div>
  </div>
);

const Section = ({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
    <div className="mb-4 flex items-center gap-2 text-neutral-900 dark:text-neutral-100">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-800">
        <Icon className="h-4 w-4" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
    </div>
    {children}
  </section>
);

const AuditItem = ({
  icon: Icon,
  label,
  value,
  userId,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  userId?: string | null;
}) => (
  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-800/70">
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-neutral-600 ring-1 ring-inset ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
          {label}
        </p>
        {userId ? (
          <Link
            to={`/profile?userId=${userId}`}
            className="mt-1 block truncate text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            {value}
          </Link>
        ) : (
          <p className="mt-1 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {value}
          </p>
        )}
      </div>
    </div>
  </div>
);

const CompanyDetailsSkeleton = () => (
  <div className="space-y-5">
    <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="border-b border-neutral-200/80 px-5 py-4 dark:border-neutral-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-3">
            <Skeleton className="h-7 w-32 dark:bg-neutral-800" />
            <Skeleton className="h-8 w-64 dark:bg-neutral-800" />
            <div className="flex flex-wrap gap-3">
              <Skeleton className="h-4 w-40 dark:bg-neutral-800" />
              <Skeleton className="h-4 w-28 dark:bg-neutral-800" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-24 rounded-xl dark:bg-neutral-800" />
            <Skeleton className="h-10 w-24 rounded-xl dark:bg-neutral-800" />
          </div>
        </div>
      </div>
      <div className="grid gap-3 px-5 py-4 sm:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-2xl dark:bg-neutral-800" />
        <Skeleton className="h-24 w-full rounded-2xl dark:bg-neutral-800" />
        <Skeleton className="h-24 w-full rounded-2xl dark:bg-neutral-800" />
      </div>
    </section>

    <Skeleton className="h-44 w-full rounded-[24px] dark:bg-neutral-800" />
    <Skeleton className="h-36 w-full rounded-[24px] dark:bg-neutral-800" />
    <Skeleton className="h-56 w-full rounded-[24px] dark:bg-neutral-800" />
  </div>
);

const CompanyDetailsPanel = ({ companyId, onEdit, onDelete }: Props) => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetCompanyByIdQuery(companyId ?? undefined);
  const { data: summaryData, isLoading: isSummaryLoading } = useGetCompanyProjectSummaryQuery(companyId ?? undefined);
  const { data: linkedProjectsData, isLoading: isLinkedProjectsLoading } = useGetCompanyLinkedProjectsQuery(
    companyId ?? undefined,
  );

  const company = data?.data;
  const summary = summaryData?.data;
  const { logoUrl, fileName: logoFileName, isLoading: isLogoLoading } = useResolvedCompanyLogo(company?.logo);
  const website = normalizeWebsite(company?.website);
  const emails = company?.emails?.filter(Boolean) ?? [];
  const phones = company?.phones?.filter(Boolean) ?? [];
  const linkedProjects = linkedProjectsData?.data ?? [];
  const organizationContacts = company?.organization_contacts ?? [];
  const myContacts = company?.my_contacts ?? [];
  const hasUpdateRecord = Boolean(company?.updated_at);
  const createdByName =
    company?.created_by_name ||
    company?.created_by_email ||
    company?.created_by ||
    "System";
  const updatedByName = hasUpdateRecord
    ? company?.updated_by_name ||
      company?.updated_by_email ||
      (company?.updated_by && company.updated_by === company.created_by ? createdByName : null) ||
      company?.updated_by ||
      "System"
    : "Not updated yet";

  if (isLoading) {
    return <CompanyDetailsSkeleton />;
  }

  if (!company) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
        Company details are not available right now.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="border-b border-neutral-200/80 px-5 py-4 dark:border-neutral-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                <Building2 className="h-3.5 w-3.5" />
                Company Profile
              </div>
              {logoUrl ? (
                <div className="mb-4 flex items-center gap-3">
                  <img
                    src={logoUrl}
                    alt={logoFileName || `${company.name} logo`}
                    className="h-16 w-16 rounded-2xl object-cover ring-1 ring-inset ring-neutral-200 dark:ring-neutral-700"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                      Brand Asset
                    </p>
                    <p className="truncate text-sm text-neutral-700 dark:text-neutral-300">
                      {logoFileName || "Company logo"}
                    </p>
                  </div>
                </div>
              ) : isLogoLoading ? (
                <div className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Loading logo...
                </div>
              ) : null}
              <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">{company.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-600 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {formatCompanyLocation(company)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  Created {formatDate(company.created_at)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onDelete && companyId ? (
                <Button
                  type="button"
                  variant="danger"
                  className="rounded-xl px-3"
                  onClick={() => onDelete(companyId)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              ) : null}
              {onEdit && companyId ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="rounded-xl px-3 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  onClick={() => onEdit(companyId)}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-3 px-5 py-4 sm:grid-cols-3">
          <StatCard
            icon={BriefcaseBusiness}
            label="Total Projects"
            value={isSummaryLoading ? "..." : summary?.total_projects ?? linkedProjects.length}
          />
          <StatCard
            icon={PlayCircle}
            label="Running"
            value={isSummaryLoading ? "..." : summary?.running_projects ?? 0}
          />
          <StatCard
            icon={CircleCheckBig}
            label="Completed"
            value={isSummaryLoading ? "..." : summary?.completed_projects ?? 0}
          />
        </div>
      </section>

      <Section icon={UserRound} title="Record Details">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <AuditItem
            icon={UserRound}
            label="Created By"
            value={createdByName}
            userId={company.created_by}
          />
          <AuditItem
            icon={CalendarDays}
            label="Created At"
            value={formatDateTime(company.created_at, "No created timestamp")}
          />
          <AuditItem
            icon={UserRound}
            label="Updated By"
            value={updatedByName}
            userId={hasUpdateRecord ? company.updated_by : undefined}
          />
          <AuditItem
            icon={CalendarDays}
            label="Updated At"
            value={formatDateTime(company.updated_at, "Not updated yet")}
          />
        </div>
      </Section>

      <Section icon={Globe} title="Contact & Presence">
        <div className="space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            {website ? (
              <a
                href={website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-neutral-800 hover:text-neutral-950 dark:text-neutral-200 dark:hover:text-white"
              >
                {company.website}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="text-neutral-500 dark:text-neutral-400">No website added</span>
            )}
          </div>

          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            <div className="flex flex-wrap gap-2">
              {emails.length ? (
                emails.map((email) => (
                  <span key={email} className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                    {email}
                  </span>
                ))
              ) : (
                <span className="text-neutral-500 dark:text-neutral-400">No email contacts</span>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            <div className="flex flex-wrap gap-2">
              {phones.length ? (
                phones.map((phone) => (
                  <span key={phone} className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                    {phone}
                  </span>
                ))
              ) : (
                <span className="text-neutral-500 dark:text-neutral-400">No phone numbers</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Organization Contacts
              </h4>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                {company.organization_contacts_count ?? organizationContacts.length}
              </span>
            </div>
            {organizationContacts.length ? (
              <div className="space-y-3">
                {organizationContacts.map((contact) => {
                  const primaryEmail = contact.emails?.find(Boolean);
                  const primaryPhone = contact.phone_numbers?.find(Boolean);

                  return (
                    <div
                      key={contact.id}
                      className="rounded-xl border border-neutral-200 px-3 py-3 dark:border-neutral-800"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                            {contact.name || "Unnamed Contact"}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                            {contact.designation ? <span>{contact.designation}</span> : null}
                            {contact.current_status ? <span>Status: {contact.current_status}</span> : null}
                            {primaryEmail ? <span>{primaryEmail}</span> : null}
                            {primaryPhone ? <span>{primaryPhone}</span> : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/contacts/${contact.id}?contact_type=organization`)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
                        >
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                No organization contacts are linked to this company.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                My Contacts
              </h4>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                {company.my_contacts_count ?? myContacts.length}
              </span>
            </div>
            {myContacts.length ? (
              <div className="space-y-3">
                {myContacts.map((contact) => {
                  const primaryEmail = contact.emails?.find(Boolean);
                  const primaryPhone = contact.phone_numbers?.find(Boolean);

                  return (
                    <div
                      key={contact.id}
                      className="rounded-xl border border-neutral-200 px-3 py-3 dark:border-neutral-800"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                            {contact.name || "Unnamed Contact"}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                            {contact.designation ? <span>{contact.designation}</span> : null}
                            {contact.current_status ? <span>Status: {contact.current_status}</span> : null}
                            {primaryEmail ? <span>{primaryEmail}</span> : null}
                            {primaryPhone ? <span>{primaryPhone}</span> : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/contacts/${contact.id}?contact_type=my_contact`)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
                        >
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                No personal contacts visible to you are linked to this company.
              </p>
            )}
          </div>
        </div>
      </Section>

      <Section icon={MapPin} title="Address">
        <div className="rounded-2xl bg-neutral-50 p-4 text-sm leading-6 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
          <p>{company.address_line_1 || "Address line 1 not added"}</p>
          {company.address_line_2 ? <p>{company.address_line_2}</p> : null}
          <p>{formatCompanyLocation(company)}</p>
        </div>
      </Section>

      <Section icon={BriefcaseBusiness} title="Linked Projects">
        {isLinkedProjectsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl dark:bg-neutral-800" />
            <Skeleton className="h-24 w-full rounded-2xl dark:bg-neutral-800" />
          </div>
        ) : linkedProjects.length ? (
          <div className="space-y-3">
            {linkedProjects.map((project) => (
              <div
                key={project.id}
                className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm transition hover:border-neutral-300 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {project.name || "Untitled Project"}
                        </p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Project workspace</p>
                      </div>
                    </div>
                    {project.description ? (
                      <p className="mt-3 text-sm leading-5 text-neutral-600 dark:text-neutral-300">
                        {project.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStageBadgeClass(project.stage_name ?? project.stage_id)}`}>
                      {project.stage_name || "No stage"}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${project.id}`)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
                    >
                      Open Project
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              <FolderKanban className="h-4 w-4" />
            </div>
            No projects are linked to this company yet.
          </div>
        )}
      </Section>
    </div>
  );
};

export default CompanyDetailsPanel;
