export const CONTACT_IMPORT_REQUIRED_HEADERS = [
  "company_name",
  "designation",
];

export const CONTACT_IMPORT_NAME_HEADERS = ["name", "first_name", "last_name"];
export const CONTACT_IMPORT_EMAIL_HEADERS = ["emails", "email"];
export const CONTACT_IMPORT_PHONE_HEADERS = ["phone_numbers", "phone_number"];
export const CONTACT_IMPORT_NOTES_HEADERS = ["notes", "description"];

export const CONTACT_IMPORT_OPTIONAL_HEADERS = [
  "address",
  "metadata",
  "city",
  "state",
  "pin_code",
  "campus_name",
  "lead_source",
  "last_name",
  ...CONTACT_IMPORT_EMAIL_HEADERS,
  ...CONTACT_IMPORT_PHONE_HEADERS,
  ...CONTACT_IMPORT_NOTES_HEADERS,
];
