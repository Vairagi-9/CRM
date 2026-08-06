import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createUserEntityFactory from './createUser.entity';
import updateUserEntityFactory from './updateUser.entity';
import userIdEntityFactory from './userId.entity';
import userFiltersEntityFactory from './userFilters.entity';
import bulkDeleteUsersEntityFactory from './bulkDeleteUsers.entity';
import toggleUserStatusEntityFactory from './toggleUserStatus.entity';
import { userModel } from '../../models';
import toggleUserEmailSentEntityFactory from './toggleUserEmailSent.entity';
import myReporteesFiltersEntityFactory from './myReporteesFilters.entity';

const ExpressValidator = ExpressValidatorWrapper;

const userEntityDependencies = { userModel };

export const createUserEntity = createUserEntityFactory(
  ExpressValidator,
  userEntityDependencies,
);
export const updateUserEntity = updateUserEntityFactory(
  ExpressValidator,
  userEntityDependencies,
);
export const userIdEntity = userIdEntityFactory(ExpressValidator);
export const userFiltersEntity = userFiltersEntityFactory(ExpressValidator);
export const bulkDeleteUsersEntity = bulkDeleteUsersEntityFactory(ExpressValidator);
export const toggleUserStatusEntity = toggleUserStatusEntityFactory(ExpressValidator);
export const toggleUserEmailSentEntity = toggleUserEmailSentEntityFactory(ExpressValidator);
export const myReporteesFiltersEntity = myReporteesFiltersEntityFactory(ExpressValidator);
