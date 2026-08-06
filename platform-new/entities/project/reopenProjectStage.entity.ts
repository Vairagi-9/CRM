import { body } from "express-validator";

const reopenProjectStageEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "stageId",
        mandatory: true,
        message: "Select a valid stage to reopen",
      },
    ],
    validations,
  );

  validations.push(
    body("reason")
      .trim()
      .notEmpty()
      .withMessage("Reopen reason is required"),
  );

  return validations;
};

export default reopenProjectStageEntity;
