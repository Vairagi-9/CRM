// entities/company/index.ts
import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper'; // adjust path
import bulkDeleteCompaniesEntityFactory from './bulkDeleteCompanies.entity';
import companyCrudIdEntityFactory from './companyId.entity';
import createCompanyCrudEntityFactory from './createCompany.entity';
import listCompaniesEntityFactory from './listCompanies.entity';
import updateCompanyCrudEntityFactory from './updateCompany.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const listCompaniesEntity = listCompaniesEntityFactory(ExpressValidator);
export const createCompanyEntity = createCompanyCrudEntityFactory(ExpressValidator);
export const companyIdEntity = companyCrudIdEntityFactory(ExpressValidator);
export const updateCompanyEntity = updateCompanyCrudEntityFactory(ExpressValidator);
export const bulkDeleteCompaniesEntity = bulkDeleteCompaniesEntityFactory(ExpressValidator);
