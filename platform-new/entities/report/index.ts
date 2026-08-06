import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import createReportTargetEntityFactory from "./createReportTarget.entity";
import updateReportTargetEntityFactory from "./updateReportTarget.entity";
import reportIdEntityFactory from "./reportId.entity";
import listReportTargetsEntityFactory from "./listReportTargets.entity";
import replaceReportPeriodsEntityFactory from "./replaceReportPeriods.entity";
import projectSummaryFiltersEntityFactory from "./projectSummaryFilters.entity";
import monthNumberEntityFactory from "./monthNumber.entity";
import projectIdEntityFactory from "./projectId.entity";
import createSalesTargetEntityFactory from "./createSalesTarget.entity";
import salesTargetFiltersEntityFactory from "./salesTargetFilters.entity";
import salesTargetInvoicesFiltersEntityFactory from "./salesTargetInvoicesFilters.entity";
import updateSalesTargetEntityFactory from "./updateSalesTarget.entity";

export const createReportTargetEntity = createReportTargetEntityFactory(ExpressValidatorWrapper);
export const updateReportTargetEntity = updateReportTargetEntityFactory(ExpressValidatorWrapper);
export const reportIdEntity = reportIdEntityFactory(ExpressValidatorWrapper);
export const listReportTargetsEntity = listReportTargetsEntityFactory(ExpressValidatorWrapper);
export const replaceReportPeriodsEntity = replaceReportPeriodsEntityFactory(ExpressValidatorWrapper);
export const projectSummaryFiltersEntity = projectSummaryFiltersEntityFactory(ExpressValidatorWrapper);
export const monthNumberEntity = monthNumberEntityFactory(ExpressValidatorWrapper);
export const projectIdEntity = projectIdEntityFactory(ExpressValidatorWrapper);
export const createSalesTargetEntity = createSalesTargetEntityFactory(ExpressValidatorWrapper);
export const salesTargetFiltersEntity = salesTargetFiltersEntityFactory(ExpressValidatorWrapper);
export const salesTargetInvoicesFiltersEntity = salesTargetInvoicesFiltersEntityFactory(
  ExpressValidatorWrapper,
);
export const updateSalesTargetEntity = updateSalesTargetEntityFactory(ExpressValidatorWrapper);
