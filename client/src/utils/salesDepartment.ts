export const isSalesDepartment = (department?: string | null) => {
  const normalized = String(department || "").trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  if (normalized.includes("wholesale")) {
    return false;
  }

  return normalized.includes("sales");
};
