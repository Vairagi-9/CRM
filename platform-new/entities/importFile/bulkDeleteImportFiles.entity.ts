const bulkDeleteImportFilesEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "ids",
        mandatory: true,
        minLength: 1,
        maxLength: 100,
        message: "ids must be an array with 1-100 items",
      },
    ],
    validations,
  );

  return validations;
};

export default bulkDeleteImportFilesEntity;
