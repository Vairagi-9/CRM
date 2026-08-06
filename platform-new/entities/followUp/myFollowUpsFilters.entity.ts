import { UUID_V1_TO_V8_REGEX } from "../validator/express-validator-wrapper";

const myFollowUpsFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  const followUpStatuses = [
    "new",
    "tellicalling",
    "follow_up",
    "technical_offer",
    "commercial_offer",
    "negotiation",
    "hold",
    "converted",
    "cancelled",
  ];
  const followUpContactTypes = [
    "my_contact",
    "organization",
    "lead",
    "file_contact",
  ];

  ExpressValidator.stringValidator(
    [
      {
        name: "search",
        query: true,
        nullable: true,
        message: "Search must be a valid string",
      },
      {
        name: "created_by",
        query: true,
        nullable: true,
        message: "created_by must be a valid UUID",
        customValidators: [
          (value: unknown) =>
            value == null || UUID_V1_TO_V8_REGEX.test(String(value)),
        ],
      },
      {
        name: "status",
        query: true,
        nullable: true,
        message: `status must be one of: ${followUpStatuses.join(", ")}`,
        customValidators: [
          (value: unknown) =>
            value == null ||
            followUpStatuses.includes(String(value)),
        ],
      },
      {
        name: "contact_type",
        query: true,
        nullable: true,
        message: `contact_type must be one of: ${followUpContactTypes.join(", ")}`,
        customValidators: [
          (value: unknown) =>
            value == null ||
            followUpContactTypes.includes(String(value)),
        ],
      },
      {
        name: "follow_up_type",
        query: true,
        nullable: true,
        message: "follow_up_type must be one of: call, meeting, email, task, chat, others",
        customValidators: [
          (value: unknown) =>
            value == null ||
            ["call", "meeting", "email", "task", "chat", "others"].includes(String(value)),
        ],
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

export default myFollowUpsFiltersEntity;
