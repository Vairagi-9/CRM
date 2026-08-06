const clean = (value: unknown) => String(value ?? "").trim();

export const normalizeEquipmentDetails = (value: unknown) => {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;

      const itemName = clean(item.item_name ?? item.itemName ?? item.name);
      if (!itemName) return null;

      return {
        item_name: itemName,
        serial_number: clean(
          item.serial_number ?? item.serialNumber ?? item.sr_no ?? item.srNo,
        ),
        make: clean(item.make),
        warranty_years: clean(item.warranty_years ?? item.warrantyYears),
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        item_name: string;
        serial_number: string;
        make: string;
        warranty_years: string;
      } => Boolean(entry),
    );
};

export const isEquipmentDetailsArray = (value: unknown) => {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;

  return value.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const item = entry as Record<string, unknown>;
    return clean(item.item_name ?? item.itemName ?? item.name).length > 0;
  });
};

