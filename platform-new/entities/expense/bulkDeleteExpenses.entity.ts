const bulkDeleteExpensesEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "ids",
        mandatory: true,
        minLength: 1,
        maxLength: 100,
        message: "ids must be an array with 1-100 items",
        customValidators: [
          (ids: unknown[]) => {
            const uuidRegex =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const normalized = ids.map((id) => String(id ?? "").trim());
            if (new Set(normalized).size !== normalized.length) {
              throw new Error("ids must not contain duplicates");
            }

            for (const id of normalized) {
              if (!uuidRegex.test(id)) {
                throw new Error(`Invalid UUID format: ${id}`);
              }
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default bulkDeleteExpensesEntity;
