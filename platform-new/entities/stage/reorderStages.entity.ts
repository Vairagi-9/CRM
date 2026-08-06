import { isStageUuidArray } from "./stageValidators";

const reorderStagesEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "stage_ids",
        mandatory: true,
        message: "Provide all stage IDs in the new order",
        customValidators: [isStageUuidArray],
      },
    ],
    validations,
  );

  return validations;
};

export default reorderStagesEntity;
