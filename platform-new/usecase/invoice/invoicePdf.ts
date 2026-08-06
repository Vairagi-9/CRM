import PDFDocument from "pdfkit";
import type {
  Invoice,
  InvoiceItem,
  InvoiceItemColumn,
  InvoiceSellerDetails,
} from "../../types";
import {
  DEFAULT_INVOICE_ITEM_COLUMNS,
  DEFAULT_INVOICE_TITLE,
  numberToWordsIndian,
} from "./invoiceHelpers";
import { HKRP_SELLER_DETAILS } from "./invoiceStaticData";

const PAGE_LEFT = 40;
const PAGE_RIGHT = 555;
const PAGE_WIDTH = PAGE_RIGHT - PAGE_LEFT;

const formatDate = (value?: Date | string | null) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const hLine = (doc: PDFKit.PDFDocument, y: number) =>
  doc
    .moveTo(PAGE_LEFT, y)
    .lineTo(PAGE_RIGHT, y)
    .strokeColor("#000")
    .lineWidth(0.7)
    .stroke();

const vLine = (doc: PDFKit.PDFDocument, x: number, y1: number, y2: number) =>
  doc.moveTo(x, y1).lineTo(x, y2).strokeColor("#000").lineWidth(0.7).stroke();

const outerBorder = (doc: PDFKit.PDFDocument, y1: number, y2: number) =>
  doc
    .rect(PAGE_LEFT, y1, PAGE_WIDTH, y2 - y1)
    .lineWidth(1)
    .strokeColor("#000")
    .stroke();

const getColumnRatio = (column: InvoiceItemColumn) => {
  const key = column.key.toLowerCase();

  if (key === "desc" || key === "description") return 4.5;
  if (key === "sr_no" || key === "srno" || key === "serial_no") return 0.9;
  if (key === "hsn_code" || key === "hsn") return 1.3;
  if (key === "unit") return 1.2;
  if (key === "qty" || key === "quantity") return 1.1;
  if (key === "rate" || key === "unit_price") return 1.5;
  if (key === "amount" || key === "total_price") return 1.7;
  return 1.4;
};

const getTableColumns = (columns?: InvoiceItemColumn[]) => {
  const safeColumns =
    columns && columns.length ? columns : DEFAULT_INVOICE_ITEM_COLUMNS;
  const ratioSum = safeColumns.reduce(
    (sum, column) => sum + getColumnRatio(column),
    0,
  );

  return safeColumns.map((column) => ({
    ...column,
    width: (getColumnRatio(column) / ratioSum) * PAGE_WIDTH,
  }));
};

const getCellText = (row: InvoiceItem, key: string) => {
  const value = row[key];
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    if (key === "amount" || key === "rate" || key === "unit_price") {
      return formatCurrency(value);
    }
    return String(value);
  }
  return value;
};

const getCellAlign = (key: string) => {
  const normalized = key.toLowerCase();
  if (normalized === "amount" || normalized === "rate" || normalized === "unit_price") {
    return "right" as const;
  }
  if (
    normalized === "sr_no" ||
    normalized === "srno" ||
    normalized === "serial_no" ||
    normalized === "qty" ||
    normalized === "quantity" ||
    normalized === "unit"
  ) {
    return "center" as const;
  }
  return "left" as const;
};

export const generateInvoicePdfBuffer = async (
  invoice: Invoice,
  sellerDetails: InvoiceSellerDetails = HKRP_SELLER_DETAILS,
) =>
  new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(Buffer.from(c)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const itemColumns = getTableColumns(invoice.item_columns);
    let y = PAGE_LEFT;
    const borderTop = y;

    hLine(doc, y);
    doc
      .font("Times-Bold")
      .fontSize(14)
      .text(sellerDetails.name.toUpperCase(), PAGE_LEFT, y + 4, {
        width: PAGE_WIDTH,
        align: "center",
      });
    y += 22;

    hLine(doc, y);
    doc
      .font("Times-Roman")
      .fontSize(9)
      .text(sellerDetails.address, PAGE_LEFT, y + 4, {
        width: PAGE_WIDTH,
        align: "center",
      });
    y += 16;

    hLine(doc, y);
    doc
      .font("Times-Bold")
      .fontSize(10)
      .text(`GSTIN : ${sellerDetails.gstin}`, PAGE_LEFT, y + 4, {
        width: PAGE_WIDTH,
        align: "center",
      });
    y += 18;

    hLine(doc, y);
    doc
      .font("Times-Bold")
      .fontSize(10)
      .text(`PAN: ${sellerDetails.pan}`, PAGE_LEFT, y + 4, {
        width: PAGE_WIDTH,
        align: "center",
      });
    y += 18;

    hLine(doc, y);
    doc
      .font("Times-Bold")
      .fontSize(11)
      .text(
        invoice.invoice_title?.trim() || DEFAULT_INVOICE_TITLE,
        PAGE_LEFT,
        y + 5,
        {
          width: PAGE_WIDTH,
          align: "center",
        },
      );
    y += 22;

    hLine(doc, y);
    const col1W = 230;
    const col2W = 170;
    const col3W = PAGE_WIDTH - col1W - col2W;
    const infoTop = y;

    doc.font("Times-Bold").fontSize(10).text("TO :", PAGE_LEFT + 4, infoTop + 4);
    doc
      .font("Times-Bold")
      .fontSize(9)
      .text(invoice.customer_name, PAGE_LEFT + 4, infoTop + 16, {
        width: col1W - 8,
      });
    doc
      .font("Times-Roman")
      .fontSize(9)
      .text(invoice.customer_address, PAGE_LEFT + 4, doc.y, {
        width: col1W - 8,
      });
    if (invoice.customer_gstin) {
      doc.text(
        `GSTIN/UIN : ${invoice.customer_gstin}`,
        PAGE_LEFT + 4,
        doc.y,
        {
          width: col1W - 8,
        },
      );
    }

    const infoBottom = Math.max(infoTop + 85, doc.y + 6);

    vLine(doc, PAGE_LEFT + col1W, infoTop, infoBottom);
    doc
      .font("Times-Bold")
      .fontSize(9)
      .text(
        `Payment Terms:- ${invoice.payment_terms ?? "-"}.`,
        PAGE_LEFT + col1W + 6,
        infoTop + 6,
        { width: col2W - 12 },
      );

    vLine(doc, PAGE_LEFT + col1W + col2W, infoTop, infoBottom);
    doc
      .font("Times-Bold")
      .fontSize(9)
      .text(`PI No : ${invoice.pi_number}`, PAGE_LEFT + col1W + col2W + 6, infoTop + 6, {
        width: col3W - 8,
      });
    doc.text(
      `DATE : ${formatDate(invoice.pi_date)}`,
      PAGE_LEFT + col1W + col2W + 6,
      infoTop + 20,
      { width: col3W - 8 },
    );

    y = infoBottom;

    hLine(doc, y);
    doc.font("Times-Bold").fontSize(10).text("BANK DETAILS :", PAGE_LEFT + 4, y + 4);
    y += 16;

    hLine(doc, y);
    const bankLines = [
      sellerDetails.name,
      `Bank Name - ${sellerDetails.bank_name}`,
      `Branch Address : ${sellerDetails.branch_address}`,
      `Bank Account Number : ${sellerDetails.account_number}`,
      `IFSC Code : ${sellerDetails.ifsc_code}`,
      `MICR Code - ${sellerDetails.micr_code}`,
    ];
    doc.font("Times-Roman").fontSize(9);
    bankLines.forEach((line, index) => doc.text(line, PAGE_LEFT + 4, y + 4 + index * 13));
    y += bankLines.length * 13 + 10;

    hLine(doc, y);
    const poLeftWidth = PAGE_WIDTH / 2;
    vLine(doc, PAGE_LEFT + poLeftWidth, y, y + 16);
    doc.font("Times-Bold").fontSize(9).text("PO No.", PAGE_LEFT + 4, y + 4);
    doc.font("Times-Roman").text(`  ${invoice.po_number ?? "-"}`, PAGE_LEFT + 38, y + 4);
    doc
      .font("Times-Bold")
      .text("PO Date", PAGE_LEFT + poLeftWidth + 4, y + 4);
    doc
      .font("Times-Roman")
      .text(`  ${formatDate(invoice.po_date)}`, PAGE_LEFT + poLeftWidth + 46, y + 4);
    y += 16;

    hLine(doc, y);
    const headerTop = y;
    const headerH = 26;
    doc
      .rect(PAGE_LEFT, headerTop, PAGE_WIDTH, headerH)
      .fillAndStroke("#ffffff", "#000");

    let cursorX = PAGE_LEFT;
    itemColumns.forEach((column, index) => {
      if (index > 0) {
        vLine(doc, cursorX, headerTop, headerTop + headerH);
      }
      doc
        .fillColor("#000")
        .font("Times-Bold")
        .fontSize(8.5)
        .text(column.label, cursorX + 2, headerTop + 8, {
          width: column.width - 4,
          align: "center",
        });
      cursorX += column.width;
    });
    y += headerH;

    invoice.items.forEach((row) => {
      hLine(doc, y);

      const rowHeight = itemColumns.reduce((maxHeight, column) => {
        const text = getCellText(row, column.key);
        const height = doc.heightOfString(text, {
          width: column.width - 8,
        });
        return Math.max(maxHeight, height + 10);
      }, 22);

      cursorX = PAGE_LEFT;
      doc.font("Times-Roman").fontSize(9);
      itemColumns.forEach((column, index) => {
        if (index > 0) {
          vLine(doc, cursorX, y, y + rowHeight);
        }

        doc.text(getCellText(row, column.key), cursorX + 4, y + 6, {
          width: column.width - 8,
          align: getCellAlign(column.key),
        });
        cursorX += column.width;
      });

      y += rowHeight;
    });

    const amountColumn = itemColumns.find((column) =>
      ["amount", "total_price"].includes(column.key.toLowerCase()),
    );
    const amountColumnWidth = amountColumn?.width ?? 90;
    const amountColumnStart = PAGE_RIGHT - amountColumnWidth;

    const totalRows: Array<{ label: string; value: number }> = [
      { label: "SUB TOTAL", value: invoice.subtotal_amount },
      { label: `GST @ ${invoice.tax_percent}%`, value: invoice.tax_amount },
      { label: "Total", value: invoice.total_amount },
      {
        label: `${invoice.advance_percent} % Advance Payment`,
        value: invoice.advance_amount,
      },
    ];

    totalRows.forEach((row) => {
      hLine(doc, y);
      vLine(doc, amountColumnStart, y, y + 16);
      doc.font("Times-Bold").fontSize(9).text(row.label, PAGE_LEFT, y + 4, {
        width: amountColumnStart - PAGE_LEFT,
        align: "center",
      });
      doc.font("Times-Roman").text(formatCurrency(Number(row.value)), amountColumnStart + 4, y + 4, {
        width: amountColumnWidth - 8,
        align: "right",
      });
      y += 16;
    });

    hLine(doc, y);
    const words = numberToWordsIndian(
      Number(invoice.advance_amount) || Number(invoice.total_amount),
    );
    doc.font("Times-Roman").fontSize(9).text(`Rupees : ${words} Only`, PAGE_LEFT + 4, y + 4, {
      width: PAGE_WIDTH - 8,
    });
    y += 18;

    hLine(doc, y);
    const sigTop = y;
    const sigH = 80;
    const mid = PAGE_LEFT + PAGE_WIDTH / 2;
    vLine(doc, mid, sigTop, sigTop + sigH);

    doc.font("Times-Bold").fontSize(9).text(`For ${sellerDetails.name}`, mid + 4, sigTop + 8, {
      width: PAGE_WIDTH / 2 - 8,
      align: "center",
    });
    doc.font("Times-Roman").fontSize(9).text("Authorised Signatory", mid + 4, sigTop + sigH - 16, {
      width: PAGE_WIDTH / 2 - 8,
      align: "center",
    });

    y += sigH;
    outerBorder(doc, borderTop, y);
    doc.end();
  });
