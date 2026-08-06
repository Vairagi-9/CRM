const projectOrderContextEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
 
  ExpressValidator.uuidValidator(
    [
      {
        name: "projectId",
        param: true,
        mandatory: true,
        message: "Invalid project ID format",
      },
    ],
    validations,
  );
 
  return validations;
};
 
export default projectOrderContextEntity;
 