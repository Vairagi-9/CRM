import http from "http";
import https from "https";
import PDFDocument from "pdfkit";
import { createDownloadPresignedUrl } from "../../utils/s3";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const COL_W = PAGE_W - MARGIN * 2;
const PHOTO_PAGE_TITLE_Y = 112;
const PHOTO_GAP = 20;

const fetchBufferFromUrl = async (url: string): Promise<{ buffer: Buffer | null; contentType: string | null }> => {
  try {
    const target = new URL(url);
    const transport = target.protocol === "https:" ? https : http;

    return await new Promise((resolve) => {
      const req = transport.request(
        target,
        {
          method: "GET",
          headers: {
            Accept: "image/*,*/*",
          },
        },
        (res) => {
          if ((res.statusCode ?? 500) >= 400) {
            res.resume();
            resolve({ buffer: null, contentType: null });
            return;
          }

          const chunks: Buffer[] = [];
          const contentType = typeof res.headers["content-type"] === "string"
            ? res.headers["content-type"]
            : null;

          res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
          res.on("end", () => resolve({ buffer: chunks.length ? Buffer.concat(chunks) : null, contentType }));
        },
      );

      req.on("error", () => resolve({ buffer: null, contentType: null }));
      req.setTimeout(20000, () => {
        req.destroy();
        resolve({ buffer: null, contentType: null });
      });
      req.end();
    });
  } catch {
    return { buffer: null, contentType: null };
  }
};

const detectImageMime = (buffer: Buffer | null): string | null => {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  return null;
};

const loadPanelImages = async (images: Array<{ path: string; heading: string }>) => {
  const loaded: Array<{ path: string; buffer: Buffer | null; contentType: string | null; heading: string }> = [];

  for (const img of images) {
    const path = String(img?.path || "").trim();
    const heading = String(img?.heading || "").trim();
    if (!path) continue;

    try {
      const signedUrl = await createDownloadPresignedUrl(path);
      const fetched = await fetchBufferFromUrl(signedUrl);
      const detectedType = fetched.contentType || detectImageMime(fetched.buffer);

      loaded.push({
        path,
        buffer: fetched.buffer,
        contentType: detectedType,
        heading,
      });
    } catch {
      loaded.push({
        path,
        buffer: null,
        contentType: null,
        heading,
      });
    }
  }

  return loaded.filter((item) => {
    const normalizedType = String(item.contentType || "").toLowerCase();
    return Boolean(item.buffer) && (normalizedType.includes("png") || normalizedType.includes("jpeg") || normalizedType.includes("jpg"));
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// CELL HELPER
// ─────────────────────────────────────────────────────────────────────────────
const cell = (
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    bold?: boolean;
    align?: "left" | "center" | "right";
    fontSize?: number;
    padX?: number;
    padY?: number;
    lineWidth?: number;
  } = {}
) => {
  const fs = opts.fontSize ?? 9;
  const px = opts.padX ?? 4;
  const py = opts.padY ?? 4;
  const lw = opts.lineWidth ?? 1;
  const font = opts.bold ? "Helvetica-Bold" : "Helvetica";

  doc.lineWidth(lw).strokeColor("#000000").rect(x, y, w, h).stroke();

  if (text) {
    doc.font(font).fontSize(fs).fillColor("#000000");
    const textHeight = doc.heightOfString(text, { width: w - px * 2 });
    const availableHeight = Math.max(h - py * 2, textHeight);
    const textY = y + py + (availableHeight - textHeight) / 2;
    doc.text(text, x + px, textY, {
      width: w - px * 2,
      align: opts.align ?? "left",
      lineBreak: true,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DRAW HEADER
// ─────────────────────────────────────────────────────────────────────────────
const drawHeader = (doc: PDFKit.PDFDocument) => {
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#000000")
    .text("INTERNAL TEST REPORTS", 100, 60, { width: 260, align: "left" });

  doc.font("Helvetica-Bold").fontSize(10).fillColor("#000000")
    .text("HKRP Innovations LTD", 410, 50, { width: 145, align: "left" });

  doc.font("Helvetica").fontSize(8).fillColor("#000000")
    .text("Shed No. 6, Mahalaxmi Compound,", 410, 63, { width: 145, align: "left" })
    .text("Kothari Industrial Estate, Santej,", 410, 72, { width: 145, align: "left" })
    .text("Ta: Kalol, Dist: Gandhinagar", 410, 81, { width: 145, align: "left" });
};

// ─────────────────────────────────────────────────────────────────────────────
// DRAW INFO TABLE
// ─────────────────────────────────────────────────────────────────────────────
const drawInfoTable = (doc: PDFKit.PDFDocument, data: Record<string, any>) => {
  const INFO_ROW_H = 20;
  const REF_ROW_H = 40;
  const COL1_LABEL_W = 75;
  const COL1_COLON_W = 8;
  const COL1_VALUE_W = 205;
  const COL2_LABEL_W = 75;
  const COL2_COLON_W = 8;
  const COL2_VALUE_W = COL_W - COL1_LABEL_W - COL1_COLON_W - COL1_VALUE_W - COL2_LABEL_W - COL2_COLON_W;

  let y = 100;
  let x = MARGIN;
  const INFO_PAD_Y = 4;

  const measureInfoRowHeight = (
    cells: Array<{
      text: string;
      width: number;
      fontSize?: number;
      padX?: number;
      padY?: number;
      bold?: boolean;
    }>
  ) => {
    const measured = cells.map((item) => {
      const font = item.bold ? "Helvetica-Bold" : "Helvetica";
      const fs = item.fontSize ?? 9;
      const px = item.padX ?? 3;
      const py = item.padY ?? INFO_PAD_Y;

      doc.font(font).fontSize(fs);
      const textHeight = doc.heightOfString(item.text || " ", {
        width: item.width - px * 2,
      });

      return textHeight + py * 2;
    });

    return Math.max(INFO_ROW_H, ...measured);
  };

  // Row 1
  const row1Height = measureInfoRowHeight([
    { text: "Customer", width: COL1_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL1_COLON_W, fontSize: 9, padX: 2 },
    { text: data.customer_name || "", width: COL1_VALUE_W, fontSize: 9, padX: 3 },
    { text: "ITR No.", width: COL2_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL2_COLON_W, fontSize: 9, padX: 2 },
    { text: data.itr_no || "", width: COL2_VALUE_W, fontSize: 8, padX: 3 },
  ]);
  cell(doc, "Customer", x, y, COL1_LABEL_W, row1Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_LABEL_W;
  cell(doc, ":", x, y, COL1_COLON_W, row1Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL1_COLON_W;
  cell(doc, data.customer_name || "", x, y, COL1_VALUE_W, row1Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_VALUE_W;
  cell(doc, "ITR No.", x, y, COL2_LABEL_W, row1Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL2_LABEL_W;
  cell(doc, ":", x, y, COL2_COLON_W, row1Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL2_COLON_W;
  cell(doc, data.itr_no || "", x, y, COL2_VALUE_W, row1Height, { fontSize: 8, padX: 3, padY: INFO_PAD_Y });
  y += row1Height;

  // Row 2
  x = MARGIN;
  const row2Height = measureInfoRowHeight([
    { text: "End Client", width: COL1_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL1_COLON_W, fontSize: 9, padX: 2 },
    { text: data.end_client || "", width: COL1_VALUE_W, fontSize: 9, padX: 3 },
    { text: "ITR Date", width: COL2_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL2_COLON_W, fontSize: 9, padX: 2 },
    { text: data.itr_date || "", width: COL2_VALUE_W, fontSize: 9, padX: 3 },
  ]);
  cell(doc, "End Client", x, y, COL1_LABEL_W, row2Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_LABEL_W;
  cell(doc, ":", x, y, COL1_COLON_W, row2Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL1_COLON_W;
  cell(doc, data.end_client || "", x, y, COL1_VALUE_W, row2Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_VALUE_W;
  cell(doc, "ITR Date", x, y, COL2_LABEL_W, row2Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL2_LABEL_W;
  cell(doc, ":", x, y, COL2_COLON_W, row2Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL2_COLON_W;
  cell(doc, data.itr_date || "", x, y, COL2_VALUE_W, row2Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  y += row2Height;

  // Row 3
  x = MARGIN;
  const row3Height = measureInfoRowHeight([
    { text: "PO No.", width: COL1_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL1_COLON_W, fontSize: 9, padX: 2 },
    { text: data.po_no || data.po_number || "", width: COL1_VALUE_W, fontSize: 9, padX: 3 },
    { text: "Job Code", width: COL2_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL2_COLON_W, fontSize: 9, padX: 2 },
    { text: data.job_code || "", width: COL2_VALUE_W, fontSize: 8, padX: 3 },
  ]);
  cell(doc, "PO No.", x, y, COL1_LABEL_W, row3Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_LABEL_W;
  cell(doc, ":", x, y, COL1_COLON_W, row3Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL1_COLON_W;
  cell(doc, data.po_no || data.po_number || "", x, y, COL1_VALUE_W, row3Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_VALUE_W;
  cell(doc, "Job Code", x, y, COL2_LABEL_W, row3Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL2_LABEL_W;
  cell(doc, ":", x, y, COL2_COLON_W, row3Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL2_COLON_W;
  cell(doc, data.job_code || "", x, y, COL2_VALUE_W, row3Height, { fontSize: 8, padX: 3, padY: INFO_PAD_Y });
  y += row3Height;

  // Row 4
  x = MARGIN;
  const row4Height = measureInfoRowHeight([
    { text: "Project", width: COL1_LABEL_W, fontSize: 9, padX: 3, bold: true },
    { text: ":", width: COL1_COLON_W, fontSize: 9, padX: 2 },
    { text: data.project_name || "", width: COL1_VALUE_W, fontSize: 9, padX: 3 },
    { text: "Item &\nPanel SN", width: COL2_LABEL_W, fontSize: 8, padX: 3, bold: true },
    { text: ":", width: COL2_COLON_W, fontSize: 9, padX: 2 },
    { text: data.item_panel_sn || "", width: COL2_VALUE_W, fontSize: 9, padX: 3 },
  ]);
  cell(doc, "Project", x, y, COL1_LABEL_W, row4Height, { bold: true, fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_LABEL_W;
  cell(doc, ":", x, y, COL1_COLON_W, row4Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL1_COLON_W;
  cell(doc, data.project_name || "", x, y, COL1_VALUE_W, row4Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  x += COL1_VALUE_W;
  cell(doc, "Item &\nPanel SN", x, y, COL2_LABEL_W, row4Height, { bold: true, fontSize: 8, padX: 3, padY: INFO_PAD_Y });
  x += COL2_LABEL_W;
  cell(doc, ":", x, y, COL2_COLON_W, row4Height, { align: "center", fontSize: 9, padX: 2, padY: INFO_PAD_Y });
  x += COL2_COLON_W;
  cell(doc, data.item_panel_sn || "", x, y, COL2_VALUE_W, row4Height, { fontSize: 9, padX: 3, padY: INFO_PAD_Y });
  y += row4Height;

  // Row 5 - Reference Drawing
  x = MARGIN;
  cell(doc, "Reference\nDrawing", x, y, COL1_LABEL_W, REF_ROW_H, { bold: true, fontSize: 9, padX: 3 });
  x += COL1_LABEL_W;
  cell(doc, ":", x, y, COL1_COLON_W, REF_ROW_H, { align: "center", fontSize: 9, padX: 2 });
  x += COL1_COLON_W;

  const REF_VALUE_W = COL_W - COL1_LABEL_W - COL1_COLON_W;
  const REF_SUB_H = REF_ROW_H / 2;
  const REF_NUM_W = 20;
  const REF_CODE_W = REF_VALUE_W - REF_NUM_W;

  cell(doc, "1", x, y, REF_NUM_W, REF_SUB_H, { fontSize: 9, padX: 3 });
  cell(doc, data.ref_drawing_1 || "", x + REF_NUM_W, y, REF_CODE_W, REF_SUB_H, { fontSize: 9, padX: 3 });
  cell(doc, "2", x, y + REF_SUB_H, REF_NUM_W, REF_SUB_H, { fontSize: 9, padX: 3 });
  cell(doc, data.ref_drawing_2 || "", x + REF_NUM_W, y + REF_SUB_H, REF_CODE_W, REF_SUB_H, { fontSize: 9, padX: 3 });

  return y + REF_ROW_H + 40;
};

// ─────────────────────────────────────────────────────────────────────────────
// DRAW FOOTER
// ─────────────────────────────────────────────────────────────────────────────
const drawFooter = (doc: PDFKit.PDFDocument, data: Record<string, any>, pageNum: number, totalPages: number) => {
  const SIG_H = 20;
  const SIG_COL_W = COL_W / 6;
  const footerY = PAGE_H - 60;
  let sx = MARGIN;

  cell(doc, "Inspected By", sx, footerY, SIG_COL_W, SIG_H, { bold: true, fontSize: 9, padX: 3 });
  sx += SIG_COL_W;
  cell(doc, data.inspected_by || "Uttam Suthar", sx, footerY, SIG_COL_W, SIG_H, { align: "center", fontSize: 9, padX: 3 });
  sx += SIG_COL_W;
  cell(doc, "Checked By", sx, footerY, SIG_COL_W, SIG_H, { bold: true, fontSize: 9, padX: 3 });
  sx += SIG_COL_W;
  cell(doc, data.checked_by || "Roshan Sharma", sx, footerY, SIG_COL_W, SIG_H, { align: "center", fontSize: 9, padX: 3 });
  sx += SIG_COL_W;
  cell(doc, "Approved By", sx, footerY, SIG_COL_W, SIG_H, { bold: true, fontSize: 9, padX: 3 });
  sx += SIG_COL_W;
  cell(doc, data.approved_by || "Jaydip Bhadiyadra", sx, footerY, SIG_COL_W, SIG_H, { align: "center", fontSize: 9, padX: 3 });

  doc.font("Helvetica").fontSize(9).fillColor("#000000")
    .text(`Page ${pageNum} of ${totalPages}`, MARGIN, PAGE_H - 30, { width: COL_W, align: "center" });
};



const drawPhotoPage = (
  doc: PDFKit.PDFDocument,
  photos: Array<{ buffer: Buffer; heading: string }>,
  pageNum: number,
  totalPages: number,
  data: Record<string, any>,
) => {
  drawHeader(doc);
  const infoTableEndY = drawInfoTable(doc, data);
  
  doc.font("Helvetica-Bold").fontSize(12).fillColor("#000000")
    .text("UPLOADED PHOTOS", MARGIN, infoTableEndY, { width: COL_W, align: "center" });

  const availableTop = infoTableEndY + 20;
  const availableBottom = PAGE_H - 110;
  const photoAreaHeight = availableBottom - availableTop;
  const photoGapHorizontal = 20;
  const slotWidth = (COL_W - photoGapHorizontal) / 2;
  
  photos.forEach((photo, index) => {
    const slotX = MARGIN + (index * (slotWidth + photoGapHorizontal));
    const labelHeight = photo.heading ? 18 : 0;
    const frameY = availableTop + labelHeight;
    const frameHeight = photoAreaHeight - labelHeight;

    if (photo.heading) {
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#000000")
        .text(photo.heading, slotX, availableTop, { width: slotWidth, align: "left" });
    }

    doc.image(photo.buffer, slotX, frameY, {
      fit: [slotWidth, frameHeight],
      align: "center",
      valign: "center",
    });
  });

  drawFooter(doc, data, pageNum, totalPages);
};

// ─────────────────────────────────────────────────────────────────────────────
// DRAW TEST TABLE HEADER
// ─────────────────────────────────────────────────────────────────────────────
const drawTestTableHeader = (doc: PDFKit.PDFDocument, y: number, TC: any, HEADER_H: number) => {
  cell(doc, "SN", TC.sn.x, y, TC.sn.w, HEADER_H, { bold: true, align: "center", fontSize: 9, padX: 2 });
  cell(doc, "TEST DESCRIPTION", TC.desc.x, y, TC.desc.w, HEADER_H, { bold: true, align: "center", fontSize: 9, padX: 3 });
  cell(doc, "CRITERIA / REFERENCE", TC.crit.x, y, TC.crit.w, HEADER_H, { bold: true, align: "center", fontSize: 9, padX: 3 });
  cell(doc, "OBSERVATION", TC.obs.x, y, TC.obs.w, HEADER_H, { bold: true, align: "center", fontSize: 9, padX: 2 });
  cell(doc, "REMARKS", TC.rem.x, y, TC.rem.w, HEADER_H, { bold: true, align: "center", fontSize: 9, padX: 3 });
  return y + HEADER_H;
};

// ─────────────────────────────────────────────────────────────────────────────
// DRAW TEST ROWS WITH PAGINATION
// ─────────────────────────────────────────────────────────────────────────────
const drawTestRowsWithPagination = (
  doc: PDFKit.PDFDocument,
  startY: number,
  rows: any[],
  TC: any,
  measureRowHeight: any,
  data: Record<string, any>,
  startPageNum: number,
  totalPages: number
) => {
  const FOOTER_SPACE = 90;
  const MAX_Y = PAGE_H - FOOTER_SPACE;
  const HEADER_H = 20;
  
  let y = startY;
  let currentPage = startPageNum;
  
  rows.forEach((row, index) => {
    const rh = measureRowHeight(row);
    
    // Check if row fits on current page
    if (y + rh > MAX_Y) {
      // Draw footer for current page
      drawFooter(doc, data, currentPage, totalPages);
      
      // Create new page
      doc.addPage();
      currentPage++;
      
      // Draw header and info table on new page
      drawHeader(doc);
      y = drawInfoTable(doc, data);
      
      // Draw table header on new page
      y = drawTestTableHeader(doc, y, TC, HEADER_H);
    }
    
    // Draw the row
    const isBold = row.bold || false;
    const snAlign: "left" | "center" | "right" = row.centerSn ? "center" : "left";

    cell(doc, row.sn || "", TC.sn.x, y, TC.sn.w, rh, { bold: isBold, align: snAlign, fontSize: 9, padX: 2 });
    cell(doc, row.desc || "", TC.desc.x, y, TC.desc.w, rh, { bold: isBold, fontSize: 9, padX: 3 });
    cell(doc, row.criteria || "", TC.crit.x, y, TC.crit.w, rh, { fontSize: 9, padX: 3 });
    cell(doc, row.obs || "", TC.obs.x, y, TC.obs.w, rh, { align: "center", fontSize: 9, padX: 2 });
    cell(doc, row.remarks || "", TC.rem.x, y, TC.rem.w, rh, { fontSize: 9, padX: 3 });

    y += rh;
  });
  
  return { finalY: y, finalPage: currentPage };
};

// ─────────────────────────────────────────────────────────────────────────────
// GENERATE ITR PDF BUFFER
// ─────────────────────────────────────────────────────────────────────────────
export const generateItrPdfBuffer = async (
  data: Record<string, any> = {}
): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 0 });
    const chunks: Buffer[] = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const TC = {
      sn: { x: MARGIN, w: 30 },
      desc: { x: MARGIN + 30, w: 175 },
      crit: { x: MARGIN + 205, w: 135 },
      obs: { x: MARGIN + 340, w: 80 },
      rem: { x: MARGIN + 420, w: COL_W - 420 },
    };

    const HEADER_H = 20;
    const MIN_ROW_H = 20;

    const measureRowHeight = (row: any) => {
      const py = 4;
      doc.font("Helvetica").fontSize(9);
      const snH = doc.heightOfString(row.sn || " ", { width: TC.sn.w - 6 });
      const descH = doc.heightOfString(row.desc || " ", { width: TC.desc.w - 6 });
      const critH = doc.heightOfString(row.criteria || "", { width: TC.crit.w - 6 });
      const obsH = doc.heightOfString(row.obs || "", { width: TC.obs.w - 4 });
      const remH = doc.heightOfString(row.remarks || "", { width: TC.rem.w - 6 });

      if (row.sn === "2.2") {
        return Math.max(MIN_ROW_H + 20, Math.max(snH, descH, critH, obsH, remH) + py * 2);
      }

      return Math.max(MIN_ROW_H, Math.max(snH, descH, critH, obsH, remH) + py * 2);
    };

    void (async () => {
      const allRows = Array.isArray(data.test_rows) ? data.test_rows : [];
      const panelImages = Array.isArray(data.panel_images)
        ? data.panel_images.map((item: any) =>
            typeof item === "string"
              ? { path: item, heading: "" }
              : { path: item?.path || "", heading: item?.heading || "" }
          )
        : [];
      const loadedImages = await loadPanelImages(panelImages);
      const imagePageCount = Math.ceil(loadedImages.length / 2);

      // Start first page
      drawHeader(doc);
      let y = drawInfoTable(doc, data);
      y = drawTestTableHeader(doc, y, TC, HEADER_H);
      
      // Draw all test rows with automatic pagination
      const { finalPage } = drawTestRowsWithPagination(
        doc,
        y,
        allRows,
        TC,
        measureRowHeight,
        data,
        1,
        0 // Placeholder, will update later
      );
      
      const testPagesCount = finalPage;
      const TOTAL_PAGES = testPagesCount + imagePageCount;
      
      // Draw footer on last test page
      drawFooter(doc, data, testPagesCount, TOTAL_PAGES);

      // Draw photo pages
      for (let imageIndex = 0; imageIndex < loadedImages.length; imageIndex += 2) {
        const currentPagePhotos = loadedImages
          .slice(imageIndex, imageIndex + 2)
          .map((photo) => ({ buffer: photo.buffer as Buffer, heading: photo.heading }));

        doc.addPage();
        drawPhotoPage(
          doc,
          currentPagePhotos,
          testPagesCount + 1 + Math.floor(imageIndex / 2),
          TOTAL_PAGES,
          data,
        );
      }

      doc.end();
    })().catch(reject);
  });
};

export const generateFirstPage = generateItrPdfBuffer;
