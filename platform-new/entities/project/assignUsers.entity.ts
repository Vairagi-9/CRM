import { isProjectUuidArray } from "./projectValidators";

const assignUsersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "id",
        param: true,
        mandatory: true,
        message: "Project ID is invalid",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "user_ids",
        mandatory: true,
        minLength: 1,
        message: "Select at least one valid user to assign",
        customValidators: [isProjectUuidArray],
      },
    ],
    validations,
  );

  return validations;
};

export default assignUsersEntity;
