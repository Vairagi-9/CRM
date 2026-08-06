import { UserRole } from '../../enums/role.enum';

const nameValidator = (value: string, fieldName: string) => {
  if (!/^[a-zA-Z\s'-]+$/.test(value)) {
    throw new Error(`${fieldName} can only contain letters, spaces, hyphens and apostrophes`);
  }
  return true;
};

const phoneArrayValidator = (phones: string[]) => {
  const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/;
  for (const phone of phones) {
    if (!phoneRegex.test(phone)) {
      throw new Error(`Invalid phone number format: ${phone}`);
    }
  }
  return true;
};

const addressValidator = (address: any) => {
  const allowedFields = ['street', 'city', 'state', 'country', 'zipCode'];
  const invalidFields = Object.keys(address).filter((key) => !allowedFields.includes(key));
  if (invalidFields.length > 0) {
    throw new Error(`Invalid address fields: ${invalidFields.join(', ')}`);
  }
  return true;
};

const permissionsArrayValidator = (permissions: string[]) => {
  if (!Array.isArray(permissions)) {
    throw new Error('Permissions must be an array of strings');
  }
  for (const p of permissions) {
    if (typeof p !== 'string') {
      throw new Error('Permissions must be an array of strings');
    }
  }
  return true;
};

const createUserEntity = (
  ExpressValidator: any,
  {
    userModel,
  }: {
    userModel: {
      getUserById: (
        id: string,
      ) => Promise<{ id: string; isActive?: boolean } | null>;
    };
  },
) => {
  const validations: any[] = [];
  ExpressValidator.stringValidator([
    { name: 'firstName', mandatory: true, minLength: 2, maxLength: 100, message: 'First name must be between 2 and 100 characters', customValidators: [
      (value: string) => nameValidator(value, 'First name'),
    ] },
    { name: 'lastName', mandatory: true, minLength: 2, maxLength: 100, message: 'Last name must be between 2 and 100 characters', customValidators: [
      (value: string) => nameValidator(value, 'Last name'),
    ] },
    { name: 'employeeId', nullable: true, maxLength: 100, message: 'Employee ID cannot exceed 100 characters' },
    { name: 'designation', nullable: true, maxLength: 150, message: 'Designation cannot exceed 150 characters' },
    { name: 'department', nullable: true, maxLength: 50, message: 'Department cannot exceed 50 characters' },
    { name: 'avatarUrl', nullable: true, maxLength: 2048, message: 'Avatar URL cannot exceed 2048 characters' },
  ], validations);
  ExpressValidator.emailValidator([
    { name: 'email', mandatory: true, message: 'Valid email is required' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'password', nullable: true, minLength: 8, message: 'Password must be at least 8 characters long', isHTML: true },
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
    {
      name: 'managerId',
      nullable: true,
      message: 'Manager must be a valid active user',
      customValidators: [
        async (value: string) => {
          if (!value) return true;
          const manager = await userModel.getUserById(value);
          return Boolean(manager?.isActive);
        },
      ],
    },
  ], validations);
  ExpressValidator.arrayValidator([
    { name: 'phoneNumbers', nullable: true, message: 'Phone numbers must be an array', customValidators: [phoneArrayValidator] },
  ], validations);
  ExpressValidator.objectValidator([
    { name: 'address', nullable: true, message: 'Address must be an object', customValidators: [addressValidator] },
  ], validations);
  ExpressValidator.arrayValidator([
    { name: 'permissions', nullable: true, message: 'Permissions must be an array of strings', customValidators: [permissionsArrayValidator] },
  ], validations);
  ExpressValidator.booleanValidator([
    { name: 'isActive', nullable: true, message: 'isActive must be a boolean' },
  ], validations);
  return validations;
};

export default createUserEntity;
