const DATA_IMAGE_REGEX = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/;
const INVENTORY_IMAGE_PREFIX = "inventory/images/";

const sanitizeFileName = (name: string) => {
  const trimmed = String(name || "").trim();
  if (!trimmed) return "inventory-image";
  return trimmed.replace(/[\\/?%*:|"<>]/g, "_").replace(/\s+/g, "_");
};

const extensionFromMimeType = (mimeType: string) => {
  const subtype = mimeType.split("/")[1] || "png";
  return subtype.toLowerCase() === "jpeg" ? "jpg" : subtype.toLowerCase();
};

export const isInventoryBase64Image = (value: unknown) => {
  return typeof value === "string" && DATA_IMAGE_REGEX.test(value.trim());
};

export const isInventoryS3Key = (value: unknown) => {
  return typeof value === "string" && value.startsWith(INVENTORY_IMAGE_PREFIX);
};

export const uploadInventoryImageToS3 = async ({
  image,
  uploadS3Object,
  uuidv7,
}: {
  image: string;
  uploadS3Object: (key: string, body: Buffer | Uint8Array | string, contentType?: string) => Promise<void>;
  uuidv7: () => string;
}) => {
  const trimmed = image.trim();
  const match = trimmed.match(DATA_IMAGE_REGEX);

  if (!match) {
    return image;
  }

  const mimeType = match[1];
  const base64Payload = match[2].replace(/\s/g, "");
  const extension = extensionFromMimeType(mimeType);
  const fileName = `${sanitizeFileName(uuidv7())}.${extension}`;
  const key = `${INVENTORY_IMAGE_PREFIX}${fileName}`;
  const buffer = Buffer.from(base64Payload, "base64");

  await uploadS3Object(key, buffer, mimeType);

  return key;
};

export const resolveInventoryImageUrl = async ({
  image,
  createDownloadPresignedUrl,
}: {
  image?: string | null;
  createDownloadPresignedUrl: (key: string) => Promise<string>;
}) => {
  if (!image) return image;

  if (isInventoryS3Key(image)) {
    return createDownloadPresignedUrl(image);
  }

  return image;
};
