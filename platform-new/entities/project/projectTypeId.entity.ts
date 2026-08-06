import { param } from "express-validator";

const projectTypeIdEntity = () => [
  param("id")
    .notEmpty()
    .withMessage("Project type id is required")
    .bail()
    .matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
    .withMessage("Project type id must be a valid UUID"),
];

export default projectTypeIdEntity;
