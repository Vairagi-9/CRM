const warrantyCreateEntity = (
  ExpressValidator: any,
  {
    isEquipmentDetailsArray,
  }: {
    isEquipmentDetailsArray: (value: unknown) => boolean;
  },
) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "project_id",
        mandatory: true,
        message: "Select a valid project",
      },
      {
        name: "order_id",
        mandatory: true,
        message: "Select a valid order",
      },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: "project_name", mandatory: false, message: "Project name must be a valid value" },
      { name: "company_name", mandatory: false, message: "Company name must be a valid value" },
      { name: "state", mandatory: false, message: "State must be a valid value" },
      { name: "city", mandatory: false, message: "City must be a valid value" },
      { name: "ac_capacity", mandatory: false, message: "AC capacity must be a valid value" },
      { name: "dc_capacity", mandatory: false, message: "DC capacity must be a valid value" },
      { name: "epc", mandatory: false, message: "EPC must be a valid value" },
      { name: "customer_name", mandatory: false, message: "Customer name must be a valid value" },
      { name: "purchase_order_no", mandatory: false, message: "Purchase order number must be a valid value" },
      { name: "po_number", mandatory: false, message: "PO number must be a valid value" },
      { name: "so_code", mandatory: false, message: "SO code must be a valid value" },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      { name: "delivery_date", mandatory: true, message: "Delivery date must be a valid date" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      {
        name: "warranty_years",
        mandatory: true,
        min: 0.1,
        message: "Warranty years must be a number greater than 0",
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: "equipment_details",
        mandatory: false,
        message: "Equipment details must be a valid array",
        customValidators: [(value: unknown) => isEquipmentDetailsArray(value)],
      },
      {
        name: "equipmentDetails",
        mandatory: false,
        message: "Equipment details must be a valid array",
        customValidators: [(value: unknown) => isEquipmentDetailsArray(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default warrantyCreateEntity;
