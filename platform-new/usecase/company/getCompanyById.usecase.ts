interface GetCompanyByIdDependencies {
  companyModel: {
    findById: (id: string) => Promise<unknown>;
    findVisibleContactsByCompanyId: (
      companyId: string,
      currentUser?: { id?: string | null },
    ) => Promise<{
      organization_contacts?: unknown[];
      organization_contacts_count?: number;
      my_contacts?: unknown[];
      my_contacts_count?: number;
      contacts_count?: number;
    }>;
  };
  NotFoundError: new (resource: string) => Error;
}

const serializeCompanyForFrontend = (company: any) => ({
  id: company.id,
  name: company.name,
  logo: company.logo ?? null,
  website: company.website ?? null,
  address_line_1: company.address_line_1 ?? null,
  address_line_2: company.address_line_2 ?? null,
  city: company.city ?? null,
  state: company.state ?? null,
  pin_code: company.pin_code ?? null,
  emails: Array.isArray(company.emails) ? company.emails : [],
  phones: Array.isArray(company.phones) ? company.phones : [],
  created_by: company.created_by ?? null,
  created_by_email: company.created_by_email ?? null,
  created_by_name: company.created_by_name ?? null,
  updated_by: company.updated_by ?? null,
  updated_by_email: company.updated_by_email ?? null,
  updated_by_name: company.updated_by_name ?? null,
  created_at: company.created_at,
  updated_at: company.updated_at ?? null,
  projects_count:
    typeof company.projects_count === "number" ? company.projects_count : undefined,
  projects: Array.isArray(company.projects) ? company.projects : undefined,
  organization_contacts_count:
    typeof company.organization_contacts_count === "number"
      ? company.organization_contacts_count
      : 0,
  organization_contacts: Array.isArray(company.organization_contacts)
    ? company.organization_contacts
    : [],
  my_contacts_count:
    typeof company.my_contacts_count === "number" ? company.my_contacts_count : 0,
  my_contacts: Array.isArray(company.my_contacts) ? company.my_contacts : [],
  contacts_count:
    typeof company.contacts_count === "number" ? company.contacts_count : 0,
});

const getCompanyByIdUsecase = ({
  companyModel,
  NotFoundError,
}: GetCompanyByIdDependencies) => {
  return async (id: string, currentUser?: { id?: string | null }) => {
    const company = await companyModel.findById(id);
    if (!company) {
      throw new NotFoundError("Company");
    }

    const visibleContacts = await companyModel.findVisibleContactsByCompanyId(
      id,
      currentUser,
    );

    return serializeCompanyForFrontend({
      ...company,
      ...visibleContacts,
    });
  };
};

export default getCompanyByIdUsecase;
