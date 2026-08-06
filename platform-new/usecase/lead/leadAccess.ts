const LEAD_ACCESSIBILITY_KEYWORDS = new Set(["all", "me", "selected"]);

const normalizeStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
    : [];

const unique = (values: string[]) => [...new Set(values)];

export const getLeadAccessibilityUserIds = (accessibility: unknown) =>
  normalizeStringArray(accessibility).filter((value) => !LEAD_ACCESSIBILITY_KEYWORDS.has(value));

export const syncLeadAccessibilityWithAssignedUsers = ({
  accessibility,
  assignedUsers,
}: {
  accessibility: unknown;
  assignedUsers: unknown;
}) => {
  const accessibilityValues = normalizeStringArray(accessibility);
  const assignedUserIds = normalizeStringArray(assignedUsers);

  if (!assignedUserIds.length || accessibilityValues.includes("all")) {
    return accessibilityValues.length ? accessibilityValues : ["me"];
  }

  const selectedUserIds = unique([
    ...getLeadAccessibilityUserIds(accessibilityValues),
    ...assignedUserIds,
  ]);

  return ["selected", ...selectedUserIds];
};
