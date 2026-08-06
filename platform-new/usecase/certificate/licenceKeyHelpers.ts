const clean = (value: unknown) => String(value ?? "").trim();

export const normalizeLicenceKeyWord = (value: unknown, fallback = "CLIENT") => {
  const firstWord = clean(value)
    .split(/\s+/)
    .filter(Boolean)[0];

  const normalized = String(firstWord ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || fallback;
};

export const extractSoCodeParts = (value: unknown) => {
  const segments = clean(value)
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (!segments.length) {
    return { so_number: "", year: "" };
  }

  const solarIndex = segments.findIndex((segment) => segment.toUpperCase() === "SOLAR");
  const soNumber =
    solarIndex >= 0 && solarIndex + 1 < segments.length
      ? segments[solarIndex + 1]
      : segments.length >= 2
        ? segments[segments.length - 2]
        : "";
  const year = segments[segments.length - 1] ?? "";

  return {
    so_number: clean(soNumber),
    year: clean(year),
  };
};

export const buildLicenceKey = ({
  endClientFirstWord,
  soCode,
}: {
  endClientFirstWord: unknown;
  soCode: unknown;
}) => {
  const { so_number, year } = extractSoCodeParts(soCode);
  const parts = [
    "INTELLISOLAR",
    normalizeLicenceKeyWord(endClientFirstWord),
    so_number || "SO",
    year || "YEAR",
  ];

  return parts.join("-");
};

export const formatCertificateDate = (value?: string | Date | null) => {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
};

export const getProjectPrimaryContact = (project: any) => {
  const contacts = Array.isArray(project?.contacts) ? project.contacts : [];
  const primary = contacts[0] ?? {};
  const emails = Array.isArray(primary.emails) ? primary.emails : [];
  const phoneNumbers = Array.isArray(primary.phone_numbers) ? primary.phone_numbers : [];

  return {
    contact_email: clean(emails[0]),
    phone_number: clean(phoneNumbers[0]),
  };
};

export const cleanMultilineText = (value: unknown, fallback = "-") => {
  const text = String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  return text || fallback;
};
