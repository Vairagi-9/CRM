import { UserRole } from '../../enums/role.enum';
import { Department } from '../../enums/ticket.enum';

const userFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'search', query: true, nullable: true, minLength: 2, message: 'Search term must be at least 2 characters' },
    { name: 'department', query: true, nullable: true, message: `Department must be one of: ${Object.values(Department).join(', ')}`, customValidators: [
      (value: string) => {
        if (!value) return true;
        if (!Object.values(Department).includes(value as Department)) {
          throw new Error(`Department must be one of: ${Object.values(Department).join(', ')}`);
        }
        return true;
      },
    ] },
  ], validations);
  ExpressValidator.fieldExistsValidator([
    { name: 'roleName', nullable: true, message: `Role must be one of: ${Object.values(UserRole).join(', ')}`, customValidators: [
      (value: string) => {
        if (!value) return true;
        if (!Object.values(UserRole).includes(value as UserRole)) {
          throw new Error(`Role must be one of: ${Object.values(UserRole).join(', ')}`);
        }
        return true;
      },
    ] },
  ], validations);
  ExpressValidator.uuidValidator([
    { name: 'managerId', query: true, nullable: true, message: 'managerId must be a valid UUID' },
  ], validations);
  ExpressValidator.booleanValidator([
    { name: 'isActive', query: true, nullable: true, message: 'isActive must be true or false' },
  ], validations);
  ExpressValidator.dateValidator([
    { name: 'createdFrom', query: true, nullable: true, message: 'createdFrom must be a valid date' },
    { name: 'createdTo', query: true, nullable: true, message: 'createdTo must be a valid date' },
  ], validations);
  return validations;
};

export default userFiltersEntity;
