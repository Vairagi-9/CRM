/**
 * ITR Certificate Creation Entity
 * Validation rules for screenshot-based ITR certificate generation
 */
const isItrTestRowArray = (value: unknown) => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      return false;
    }

    const candidate = row as Record<string, unknown>;
    const stringFields = ["sn", "desc", "criteria", "obs", "remarks"];

    return stringFields.every((field) => {
      const fieldValue = candidate[field];
      return fieldValue == null || typeof fieldValue === "string";
    });
  });
};

const isStringArray = (value: unknown) => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => typeof item === "string");
};

const itrCreateEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        mandatory: true,
        message: "Select a valid project. Project ID is required.",
      },
      {
        name: "order_id",
        mandatory: false,
        nullable: true,
        message: "Order ID must be a valid UUID if provided.",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: "project_name",
        mandatory: false,
        nullable: true,
        message: "Project name must be a valid string.",
      },
      {
        name: "so_code",
        mandatory: false,
        nullable: true,
        message: "SO code must be a valid string.",
      },
      {
        name: "customer_name",
        mandatory: false,
        nullable: true,
        message: "Customer name must be a valid string.",
      },
      {
        name: "end_client",
        mandatory: false,
        nullable: true,
        message: "End client must be a valid string.",
      },
      {
        name: "po_no",
        mandatory: false,
        nullable: true,
        message: "PO number must be a valid string.",
      },
      {
        name: "itr_no",
        mandatory: false,
        nullable: true,
        message: "ITR number must be a valid string.",
      },
      {
        name: "itr_date",
        mandatory: false,
        nullable: true,
        message: "ITR date must be a valid string.",
      },
      {
        name: "job_code",
        mandatory: false,
        nullable: true,
        message: "Job code must be a valid string.",
      },
      {
        name: "item_panel_sn",
        mandatory: false,
        nullable: true,
        message: "Item and panel serial number must be a valid string.",
      },
      {
        name: "ref_drawing_1",
        mandatory: false,
        nullable: true,
        message: "Reference drawing 1 must be a valid string.",
      },
      {
        name: "ref_drawing_2",
        mandatory: false,
        nullable: true,
        message: "Reference drawing 2 must be a valid string.",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "test_rows",
        mandatory: false,
        nullable: true,
        message: "test_rows must be an array of valid ITR table rows.",
        customValidators: [isItrTestRowArray],
      },
      {
        name: "panel_images",
        mandatory: false,
        nullable: true,
        message: "panel_images must be an array of image file paths.",
        customValidators: [isStringArray],
      },
    ],
    validations,
  );

  return validations;
};

export default itrCreateEntity;
