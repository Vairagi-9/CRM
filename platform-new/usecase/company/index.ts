import { Database } from '../../config/db';
import { cacheDel, cacheDelByPattern } from '../../config/redis';
import { v7 as uuidv7 } from 'uuid';
import { companyModel, documentModel } from '../../models';
import { getPaginationMeta } from '../../utils/pagination';
import { logger, NotFoundError, ValidationError } from '../../utils';
import bulkDeleteCompaniesUsecaseFactory from './bulkDeleteCompanies.usecase';
import { makeCompanyCrudModel } from '../../models/company.model';
import createCompanyUsecaseFactory from './createCompany.usecase';
import getCompanyByIdUsecaseFactory from './getCompanyById.usecase';
import getCompanyProjectsSummaryUsecaseFactory from './getCompanyProjectsSummary.usecase';
import getCompanySummaryUsecaseFactory from './getCompanySummary.usecase';
import listCompaniesUsecaseFactory from './listCompanies.usecase';
import updateCompanyUsecaseFactory from './updateCompany.usecase';

const companyCrudModel = makeCompanyCrudModel({
  Database,
  uuidv7,
  cacheDel,
  cacheDelByPattern,
});
const companyShared = {
  companyCrudModel,
  documentModel,
  logger,
  NotFoundError,
  ValidationError,
};

export const listCompaniesUsecase = listCompaniesUsecaseFactory({
  companyModel,
  getPaginationMeta,
  logger,
});
export const getCompanyByIdUsecase = getCompanyByIdUsecaseFactory({
  companyModel,
  NotFoundError,
});
export const getCompanySummaryUsecase = getCompanySummaryUsecaseFactory({
  companyModel,
});
export const bulkDeleteCompaniesUsecase = bulkDeleteCompaniesUsecaseFactory({
  companyModel,
  logger,
});
export const createCompanyUsecase =
  createCompanyUsecaseFactory(companyShared);
export const updateCompanyUsecase =
  updateCompanyUsecaseFactory(companyShared);
export const getCompanyProjectsSummaryUsecase =
  getCompanyProjectsSummaryUsecaseFactory(companyShared);
