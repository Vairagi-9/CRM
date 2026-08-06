export const FILE_CONTACT_IMPORT_REQUIRED_HEADERS = ["name"];
export const FILE_CONTACT_METADATA_FIELD_ORDER_KEY = "__metadata_field_order";
export const FILE_CONTACT_IMPORT_EMAIL_HEADERS = ["email", "emails", "email_address", "email_addresses"];
export const FILE_CONTACT_IMPORT_PHONE_HEADERS = [
  "phone_no",
  "phone_number",
  "phone_numbers",
  "phone",
  "mobile",
  "mobile_no",
  "mobile_number",
  "contact_no",
  "contact_number",
];

export const FILE_CONTACT_IMPORT_HEADER_ALIASES: Record<string, string> = {
  company: "company_name",
  companyname: "company_name",
  organization: "company_name",
  organisation: "company_name",
  phone: "phone_no",
  phone_number: "phone_no",
  phone_numbers: "phone_no",
  mobile: "phone_no",
  mobile_no: "phone_no",
  mobile_number: "phone_no",
  contact_no: "phone_no",
  contact_number: "phone_no",
  emails: "email",
  email_address: "email",
  email_addresses: "email",
  pincode: "pin",
  pin_code: "pin",
  postal_code: "pin",
  zip: "pin",
  zip_code: "pin",
};

// Only EXACT matches to our standard DB columns are extracted.
// Everything else goes into metadata as-is, preserving the file's original field names.
export const FILE_CONTACT_IMPORT_KNOWN_HEADERS = [
  "name",
  "company_id",
  "company_name",
  "designation",
  "notes",
  "description",
  "status",
  "city",
  "state",
  "pin",
  "pin_code",
  "pincode",
  "postal_code",
  "zip",
  "zip_code",
  "metadata",
  ...FILE_CONTACT_IMPORT_EMAIL_HEADERS,
  ...FILE_CONTACT_IMPORT_PHONE_HEADERS,
];

export const FILE_CONTACT_IMPORT_OPTIONAL_HEADERS = [
  "company_name",
  "company_id",
  "designation",
  "notes",
  "description",
  "status",
  "city",
  "state",
  "pin",
  "pin_code",
  "pincode",
  "postal_code",
  "zip",
  "zip_code",
  "metadata",
  ...FILE_CONTACT_IMPORT_EMAIL_HEADERS,
  ...FILE_CONTACT_IMPORT_PHONE_HEADERS,
];
