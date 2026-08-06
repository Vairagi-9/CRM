export const CATEGORY_VALUES = [
  'ENCLOSURE',
  'ELECTRONICS',
  'SWITCH GEAR',
  'WIRES',
  'LUGS',
  'STRIP & SCREW',
  '485',
  '232',
  'WIFI',
  'OTHERS',
];

export const MOVEMENT_TYPES = ['PURCHASE', 'REPAIR_OUT', 'REPAIR_IN', 'IN_STOCK'];
export const REFERENCE_TYPES = ['MANUAL', 'PROJECT', 'ORDER', 'REPAIR'];
export const MOVEMENT_STATUS = ['IN_STOCK', 'ORDER', 'REPAIR', 'SCRAPPED'];

export const isValidInventoryImage = (value: unknown): boolean => {
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed) return true;

  if (/^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
