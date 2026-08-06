import { ValidationError } from "../../utils";

const GST_LOOKUP_BASE_URL =
  "https://sheet.gstincheck.co.in/check/170fceabf5e82ccf215be840dc3dee37";

const pickFirstString = (...values: unknown[]): string => {
  const candidate = values.find(
    (value) => typeof value === "string" && value.trim().length > 0,
  );

  return typeof candidate === "string" ? candidate.trim() : "";
};

const buildAddressFromPayload = (payload: Record<string, unknown>): string => {
  const pradr = payload.pradr as Record<string, unknown> | undefined;
  const addr = (pradr?.addr ?? payload.address) as Record<string, unknown> | undefined;

  const parts = [
    pickFirstString(addr?.bnm, payload.address_line_1),
    pickFirstString(addr?.st, payload.address_line_2),
    pickFirstString(addr?.loc, payload.city),
    pickFirstString(addr?.dst, payload.state),
    pickFirstString(addr?.pncd, payload.pin_code),
  ].filter(Boolean);

  return parts.join(", ");
};

const collectObjects = (value: unknown, bucket: Record<string, unknown>[]) => {
  if (!value || typeof value !== "object") {
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectObjects(item, bucket));
    return;
  }

  const obj = value as Record<string, unknown>;
  bucket.push(obj);

  Object.values(obj).forEach((child) => collectObjects(child, bucket));
};

const findFirstStringInObjects = (
  objects: Record<string, unknown>[],
  keys: string[],
): string => {
  for (const obj of objects) {
    for (const key of keys) {
      const value = obj[key];
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }
  }

  return "";
};

export const lookupGstinDetails = async (gstin: string) => {
  try {
    const response = await fetch(
      `${GST_LOOKUP_BASE_URL}/${encodeURIComponent(gstin)}`,
    );

    if (!response.ok) {
      return {
        gstin,
        tradeNam: "",
        adr: "",
      };
    }

    const result = (await response.json()) as Record<string, unknown>;
    const objects: Record<string, unknown>[] = [];
    collectObjects(result, objects);

    const payload = objects.find(
      (obj) =>
        typeof obj.gstin === "string" ||
        typeof obj.GSTIN === "string" ||
        typeof obj.tradeNam === "string" ||
        typeof obj.lgnm === "string",
    ) ?? result;

    const tradeNam = pickFirstString(
      payload.tradeNam,
      payload.lgnm,
      payload.legal_name,
      payload.customer_name,
      payload.name,
      findFirstStringInObjects(objects, [
        "tradeNam",
        "lgnm",
        "legal_name",
        "customer_name",
        "name",
      ]),
    );

    const normalizedGstin = pickFirstString(
      payload.gstin,
      payload.GSTIN,
      payload.gstNumber,
      findFirstStringInObjects(objects, ["gstin", "GSTIN", "gstNumber"]),
      gstin,
    );

    const adr = pickFirstString(
      (payload.pradr as Record<string, unknown> | undefined)?.adr,
      payload.adr,
      findFirstStringInObjects(objects, ["adr"]),
      buildAddressFromPayload(payload),
    );

    if (!tradeNam || !normalizedGstin) {
      return {
        gstin,
        tradeNam: "",
        adr: "",
      };
    }

    return {
      gstin: normalizedGstin,
      tradeNam,
      adr,
    };
  } catch (error) {
    return {
      gstin,
      tradeNam: "",
      adr: "",
    };
  }
};
