export const normalizeBoolean = (value: unknown): boolean | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;

  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return undefined;
};

export const normalizeDateFilter = (value: unknown, options?: { endOfDay?: boolean }) => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (typeof value !== 'string') return value;

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    if (options?.endOfDay) {
      return new Date(`${trimmed}T23:59:59.999Z`);
    }
    return new Date(`${trimmed}T00:00:00.000Z`);
  }

  return new Date(trimmed);
};
