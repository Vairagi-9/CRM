import {
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import type { InvoiceSellerDetails, InvoiceSnapshot } from "../../types";

const s3Client = new S3Client({
  region: process.env.AWS_REGION as string,
});

const bucket = process.env.AWS_S3_BUCKET as string;

const streamToBuffer = async (stream: any): Promise<Buffer> => {
  if (!stream) {
    return Buffer.alloc(0);
  }

  if (typeof stream.transformToByteArray === "function") {
    const bytes = await stream.transformToByteArray();
    return Buffer.from(bytes);
  }

  const chunks: Buffer[] = [];

  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
};

const isLegacySellerSnapshot = (
  value: unknown,
): value is InvoiceSellerDetails => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === "string" &&
    typeof candidate.address === "string" &&
    typeof candidate.gstin === "string"
  );
};

export const buildInvoicePdfKey = (invoiceId: string) =>
  `invoices/${invoiceId}/invoice.pdf`;

export const buildInvoiceSnapshotKey = (invoiceId: string) =>
  `invoices/${invoiceId}/snapshot.json`;

export const uploadInvoicePdfBuffer = async (
  key: string,
  buffer: Buffer,
): Promise<void> => {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: "application/pdf",
    }),
  );
};

export const uploadInvoiceSnapshot = async (
  key: string,
  snapshot: InvoiceSnapshot,
): Promise<void> => {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: JSON.stringify(snapshot),
      ContentType: "application/json",
    }),
  );
};

export const downloadInvoicePdfBuffer = async (
  key: string,
): Promise<Buffer | null> => {
  try {
    const result = await s3Client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    return await streamToBuffer(result.Body);
  } catch (error: any) {
    if (
      error instanceof NoSuchKey ||
      error?.name === "NoSuchKey" ||
      error?.$metadata?.httpStatusCode === 404
    ) {
      return null;
    }

    throw error;
  }
};

export const downloadInvoiceSnapshot = async (
  key: string,
): Promise<InvoiceSnapshot | null> => {
  try {
    const result = await s3Client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    const content = await streamToBuffer(result.Body);
    const parsed = JSON.parse(content.toString("utf8")) as unknown;

    if (isLegacySellerSnapshot(parsed)) {
      return {
        seller_details: parsed,
        po_number: null,
        po_date: null,
        invoice_title: null,
        item_columns: [],
      };
    }

    return parsed as InvoiceSnapshot;
  } catch (error: any) {
    if (
      error instanceof NoSuchKey ||
      error?.name === "NoSuchKey" ||
      error?.$metadata?.httpStatusCode === 404
    ) {
      return null;
    }

    throw error;
  }
};
