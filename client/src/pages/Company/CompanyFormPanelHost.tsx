import { useGetCompanyByIdQuery } from "@/services/operations/company/api";
import { closeCompanyForm } from "@/store/companySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import CompanyForm from "./CompanyForm";
import CompanySidePanel from "./CompanySidePanel";

const CompanyFormPanelHost = () => {
  const dispatch = useAppDispatch();
  const { formOpen, editingCompanyId } = useAppSelector((state) => state.company);
  const { data: editingCompanyData, isLoading: isEditingCompanyLoading } =
    useGetCompanyByIdQuery(editingCompanyId ?? undefined);

  return (
    <CompanySidePanel
      open={formOpen}
      title={editingCompanyId ? "Edit Company" : "Create Company"}
      subtitle={
        editingCompanyId
          ? "Update the company profile, contact channels, and address information."
          : "Add a new company record with clean contact and address details."
      }
      onClose={() => {
        dispatch(closeCompanyForm());
      }}
    >
      <CompanyForm
        key={editingCompanyId ?? "create-company"}
        companyId={editingCompanyId}
        company={editingCompanyData?.data ?? null}
        loading={Boolean(editingCompanyId) && isEditingCompanyLoading}
        onClose={() => {
          dispatch(closeCompanyForm());
        }}
      />
    </CompanySidePanel>
  );
};

export default CompanyFormPanelHost;



