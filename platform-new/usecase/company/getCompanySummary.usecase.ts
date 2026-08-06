import { CompanySummary } from "../../types/company.types";

interface GetCompanySummaryDependencies {
  companyModel: {
    getSummary: () => Promise<CompanySummary>;
  };
}

const getCompanySummaryUsecase = ({
  companyModel,
}: GetCompanySummaryDependencies) => {
  return async () => companyModel.getSummary();
};

export default getCompanySummaryUsecase;
