const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;

export const isGstin = (value?: string | null) => {
  if (!value) return false;
  return GSTIN_REGEX.test(value.trim());
};

export const isInvoiceItemsArray = (value: unknown): boolean => {
  if (!Array.isArray(value) || value.length === 0) {
    return false;
  }

  return value.every((item) => {
    if (!item || typeof item !== "object") return false;

    const candidate = item as Record<string, unknown>;
    const values = Object.values(candidate);

    return values.some((cell) => {
      if (typeof cell === "string") {
        return cell.trim().length > 0;
      }

      return typeof cell === "number" && Number.isFinite(cell);
    });
  });
};
