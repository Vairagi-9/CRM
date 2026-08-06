import { UUID_V1_TO_V8_REGEX } from "../validator/express-validator-wrapper";

export const isStageUuidArray = (value: string[]): boolean =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => UUID_V1_TO_V8_REGEX.test((item || "").trim()));
