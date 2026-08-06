import type { FieldConfig } from "../types/FormTypes";
const fields: FieldConfig[] = [
  {
    type: "text",
    label: "First Name",
    name: "firstName",
    placeholder: "Enter your first name"
  },
  {
    type: "email",
    label: "Email",
    name: "email",
    placeholder: "Enter your email"
  },
  {
    type: "password",
    label: "Password",
    name: "password"
  },
  {
    type: "number",
    label: "Age",
    name: "age"
  },
  {
    type: "textarea",
    label: "About You",
    name: "about"
  },
  {
    type: "select",
    label: "Role",
    name: "role",
    options: [
      { label: "Admin", value: "admin" },
      { label: "User", value: "user" }
    ]
  },
  {
    type: "radio",
    label: "Gender",
    name: "gender",
    options: [
      { label: "Male", value: "male" },
      { label: "Female", value: "female" }
    ]
  },
  {
    type: "checkbox",
    label: "Accept Terms",
    name: "terms"
  },
  {
    type: "date",
    label: "Date of Birth",
    name: "dob"
  },
  {
    type: "file",
    label: "Upload Resume",
    name: "resume"
  }
];
export default fields;