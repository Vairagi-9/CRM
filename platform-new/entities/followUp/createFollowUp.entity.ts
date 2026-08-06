import { isSupportedFollowUpContactType } from "../../utils/contactType";

const FOLLOW_UP_STATUS_VALUES = new Set([
  "new",
  "tellicalling",
  "follow_up",
  "technical_offer",
  "commercial_offer",
  "negotiation",
  "converted",
  "cancelled",
  "hold",
]);

const FOLLOW_UP_TYPE_VALUES = new Set([
  "call",
  "meeting",
  "email",
  "task",
  "chat",
  "others",
]);

const createFollowUpEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "contact_type",
        nullable: true,
        message: "Contact type must be organization, my_contact, lead, or file_contact",
        customValidators: [(value: unknown) => isSupportedFollowUpContactType(value)],
      },
      {
        name: "status",
        nullable: true,
        message: "Invalid follow up status",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && FOLLOW_UP_STATUS_VALUES.has(value),
        ],
      },
      {
        name: "follow_up_type",
        nullable: true,
        message: "Invalid follow up type",
        customValidators: [
          (value: unknown) =>
            typeof value === "string" && FOLLOW_UP_TYPE_VALUES.has(value),
        ],
      },
      {
        name: "title",
        nullable: true,
        maxLength: 255,
        message: "Title cannot exceed 255 characters",
        isHTML: true,
      },
      {
        name: "description",
        nullable: true,
        maxLength: 5000,
        message: "Description cannot exceed 5000 characters",
        isHTML: true,
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "follow_up_date",
        nullable: true,
        message: "Invalid follow up date",
      },
      {
        name: "next_follow_up_date",
        nullable: true,
        message: "Invalid next follow up date",
      },
      {
        name: "closing_date",
        nullable: true,
        message: "Invalid closing date",
      },
    ],
    validations,
  );

  return validations;
};

export default createFollowUpEntity;
