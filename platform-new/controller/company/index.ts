import {
  bulkDeleteCompaniesUsecase,
  createCompanyUsecase,
  getCompanyByIdUsecase,
  getCompanyProjectsSummaryUsecase,
  getCompanySummaryUsecase,
  listCompaniesUsecase,
  updateCompanyUsecase,
} from "../../usecase/company";

import { ApiResponseHandler } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import { getPaginationParams } from "../../utils/pagination";
import bulkDeleteCompaniesControllerFactory from "./bulkDeleteCompanies.controller";
import createCompanyControllerFactory from "./createCompany.controller";
import getCompanyByIdControllerFactory from "./getCompanyById.controller";
import getCompanyProjectsSummaryControllerFactory from "./getCompanyProjectsSummary.controller";
import getCompanySummaryControllerFactory from "./getCompanySummary.controller";
import listCompaniesControllerFactory from "./listCompanies.controller";
import updateCompanyControllerFactory from "./updateCompany.controller";

export const listCompanies = listCompaniesControllerFactory({
  listCompaniesUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
});

export const createCompany = createCompanyControllerFactory({
  createCompanyUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});

export const bulkDeleteCompanies = bulkDeleteCompaniesControllerFactory({
  bulkDeleteCompaniesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});

export const getCompanySummary = getCompanySummaryControllerFactory({
  getCompanySummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});

export const getCompanyById = getCompanyByIdControllerFactory({
  getCompanyByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});

export const updateCompany = updateCompanyControllerFactory({
  updateCompanyUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});

export const getCompanyProjectsSummary =
  getCompanyProjectsSummaryControllerFactory({
    getCompanyProjectsSummaryUsecase,
    ApiResponseHandler,
    asyncHandler,
    logger,
  });
