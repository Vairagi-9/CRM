type MaybeRecord = Record<string, unknown> | null | undefined;

const pickFirstString = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? "").trim();
    if (normalized) return normalized;
  }
  return "";
};

export const getCreatorEmployeeId = (expense: MaybeRecord) => {
  if (!expense) return "";
  return pickFirstString(
    (expense as any).created_by_employee_id,
    (expense as any).createdByEmployeeId,
    (expense as any).created_by_employeeId,
    (expense as any).employee_id,
    (expense as any).employeeId,
  );
};

export const formatEmployeeNameWithId = (name: unknown, employeeId: unknown) => {
  const base = String(name ?? "").trim();
  const id = String(employeeId ?? "").trim();

  if (!id) return base;
  if (!base) return `(${id})`;
  if (base.includes(`(${id})`)) return base;
  return `${base} (${id})`;
};

