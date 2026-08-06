import { isSupportedFollowUpContactType } from "../../utils/contactType";

const followUpFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "contact_type",
        query: true,
        nullable: true,
        message: "Contact type must be organization, my_contact, lead, or file_contact",
        customValidators: [(value: unknown) => isSupportedFollowUpContactType(value)],
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      {
        name: "page",
        query: true,
        nullable: true,
        min: 1,
        message: "Page must be a positive integer",
      },
      {
        name: "limit",
        query: true,
        nullable: true,
        min: 1,
        max: 100,
        message: "Limit must be between 1 and 100",
      },
    ],
    validations,
  );

  return validations;
};

export default followUpFiltersEntity;
