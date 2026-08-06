import { isProjectStagePlanArray } from "./projectValidators";

const stagePlansEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: "stages",
        nullable: true,
        message:
          "Stages must be an array of objects with stage_id, expected_start_date, and expected_end_date",
        customValidators: [isProjectStagePlanArray],
      },
    ],
    validations,
  );

  return validations;
};

export default stagePlansEntity;
