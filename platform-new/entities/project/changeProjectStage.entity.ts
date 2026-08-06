import { body } from "express-validator";

const changeProjectStageEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: "stage_id",
        mandatory: false,
        message: "Select a valid stage",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      {
        name: "expected_start_date",
        nullable: true,
        message: "Expected start date must be a valid date",
      },
      {
        name: "expected_end_date",
        nullable: true,
        message: "Expected end date must be a valid date",
      },
    ],
    validations,
  );

  validations.push(
    body().custom((value: any, { req }: any) => {
      const { stage_id, stage_ids } = req.body;
      if (stage_id === undefined && stage_ids === undefined) {
        throw new Error("Either stage_id or a list of stage_ids must be provided.");
      }
      if (stage_ids !== undefined) {
        if (!Array.isArray(stage_ids)) {
          throw new Error("stage_ids must be an array of UUIDs.");
        }
        for (const id of stage_ids) {
          if (
            typeof id !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
          ) {
            throw new Error("Each stage ID in stage_ids must be a valid UUID.");
          }
        }
      }
      return true;
    }),
  );

  return validations;
};

export default changeProjectStageEntity;
