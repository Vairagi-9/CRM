import { UUID_V1_TO_V8_REGEX } from "../validator/express-validator-wrapper";

export const isProjectUuidArray = (value: string[]): boolean =>
  Array.isArray(value) &&
  value.every((item) => UUID_V1_TO_V8_REGEX.test((item || "").trim()));

export const isProjectUrlArray = (value: string[]): boolean =>
  Array.isArray(value) &&
  value.every((item) => {
    if (typeof item !== "string" || !item.trim()) return false;

    try {
      const url = new URL(item.trim());
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  });

export const isProjectStringArray = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.every((item) => typeof item === "string" && item.trim().length > 0);

export const isProjectOneOf = (
  value: string,
  allowedValues: readonly string[],
): boolean => allowedValues.includes((value || "").trim());

const isValidDateString = (value: unknown): boolean => {
  if (typeof value !== "string" || !value.trim()) return false;

  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

export const isProjectStagePlanArray = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.every((item) => {
    if (!item || typeof item !== "object") return false;

    const stagePlan = item as {
      stage_id?: unknown;
      expected_start_date?: unknown;
      expected_end_date?: unknown;
    };

    return (
      typeof stagePlan.stage_id === "string" &&
      UUID_V1_TO_V8_REGEX.test(stagePlan.stage_id.trim()) &&
      isValidDateString(stagePlan.expected_start_date) &&
      isValidDateString(stagePlan.expected_end_date)
    );
  });
