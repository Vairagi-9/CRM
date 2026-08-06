import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import getDashboardSummaryEntityFactory from "./getDashboardSummary.entity";

export const getDashboardSummaryEntity =
  getDashboardSummaryEntityFactory(ExpressValidatorWrapper);
