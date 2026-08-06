import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 32;


const resolvePath = (...candidates: string[]) => candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];
const resolveAssetPath = (fileName: string) =>
  resolvePath(
    path.resolve(__dirname, "../../assets/certificate-templates", fileName),
    path.resolve(__dirname, "../../../assets/certificate-templates", fileName),
  );

const LOGO_PATH = resolveAssetPath("intellisolar-logo.png");

type WarrantyEquipmentRow = {
  item_name: string;
  serial_number: string;
  make: string;
  warranty_years: string;
};

type WarrantyCertificateData = {
  customer_name: string;
  purchase_order_no: string;
  delivery_date: string | Date;
  equipment_details: WarrantyEquipmentRow[];
  warranty_years: number;
};

type PageTextOptions = {
  width?: number;
  align?: "left" | "center" | "right" | "justify";
  lineGap?: number;
  paragraphGap?: number;
};

const COLORS = {
  text: "#111111",
  muted: "#4a4a4a",
  border: "#000000",
  frame: "#5d7086",
  divider: "#9a9a9a",
};

const FIRST_PAGE = {
  titleY: 145,
  introX: 48,
  introY: 185,
  introWidth: 500,
  tableX: 48,
  tableTopGap: 20,
  tableWidth: 500,
  footerY: PAGE_HEIGHT - 78,
};

const TABLE = {
  infoRowHeight: 20,
  headerRowHeight: 18,
  firstDataMinHeight: 35,
  dataMinHeight: 24,
  outerLineWidth: 0.8,
  innerLineWidth: 0.5,
  cellPaddingX: 8,
  cellPaddingY: 6,
  fontSize: 8.5,
  headerFontSize: 9,
  infoFontSize: 9,
  labelWidth: 120,
  serialWidth: 200,
  makeWidth: 55,
};

const SECOND_PAGE = {
  titleY: 118,
  subtitleY: 143,
  sectionOneY: 172,
  contentX: 48,
  contentWidth: 510,
};

const THIRD_PAGE = {
  claimTitleY: 139,
  claimBodyY: 171,
  limitsTitleY: 403,
  limitsBodyY: 425,
  validityTitleY: 551,
  validityBodyY: 574,
  systemTitleY: 640,
  systemBodyY: 656,
  contentX: 34,
  contentWidth: 532,
  headingX: 37,
  headingWidth: 526,
  bodyFontSize: 9,
  bodyLineGap: 1.5,
  sectionFontSize: 9.5,
};

const clean = (value: unknown, fallback = "-") => {
  const text = String(value ?? "").trim();
  return text || fallback;
};

const normalizeMultiline = (value: unknown, fallback = "-") =>
  String(value ?? fallback)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

const normalizeParagraphs = (paragraphs: string[]) =>
  paragraphs
    .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");

const formatDate = (value?: string | Date | null) => {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
};

const formatWarrantyYearsText = (value: unknown) => {
  const years = Number(value);
  if (!Number.isFinite(years) || years <= 0) return "2 years";
  return `${years} ${years === 1 ? "year" : "years"}`;
};

const formatWarrantyYearsHeading = (value: unknown) => {
  const years = Number(value);
  if (!Number.isFinite(years) || years <= 0) return "2-year";
  return `${years}-year`;
};

const formatWarrantyMonthsText = (value: unknown) => {
  const years = Number(value);
  if (!Number.isFinite(years) || years <= 0) return "24 months";
  return `${years * 12} months`;
};

const drawFrame = (doc: PDFKit.PDFDocument) => {
  doc
    .moveTo(22, 20)
    .lineTo(22, PAGE_HEIGHT - 20)
    .lineTo(PAGE_WIDTH - 22, PAGE_HEIGHT - 20)
    .lineWidth(1)
    .strokeColor(COLORS.frame)
    .stroke();
};

const drawLogo = (doc: PDFKit.PDFDocument) => {
  if (fs.existsSync(LOGO_PATH)) {
    doc.image(LOGO_PATH, 32, 28, { width: 180 });
  }
};

const drawPageHeading = (doc: PDFKit.PDFDocument, title: string, y: number, size: number) => {
  doc.font("Helvetica-Bold").fontSize(size).fillColor(COLORS.text).text(title, PAGE_MARGIN, y, {
    width: PAGE_WIDTH - PAGE_MARGIN * 2,
    align: "center",
  });
};

const textBlockHeight = (
  doc: PDFKit.PDFDocument,
  text: string,
  fontName: string,
  fontSize: number,
  options: PageTextOptions,
) => {
  doc.font(fontName).fontSize(fontSize);
  return doc.heightOfString(text, options);
};

const drawMeasuredText = (
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  {
    font,
    fontSize,
    color = COLORS.text,
    options,
  }: {
    font: string;
    fontSize: number;
    color?: string;
    options: PDFKit.Mixins.TextOptions;
  },
) => {
  doc.font(font).fontSize(fontSize).fillColor(color).text(text, x, y, options);
  return textBlockHeight(doc, text, font, fontSize, options);
};

const drawFooter = (doc: PDFKit.PDFDocument) => {
  const y = PAGE_HEIGHT - 70;

  // Left - SIDDHI HOUSE
  doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.text)
     .text('"CORPORATE OFFICE"', 36, y);

  doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted)
     .text("1314 & 1315 Elite Magnum,", 36, y + 11)
     .text("Opposite Utsav Elegance Bhuyangdev,", 36, y + 19)
     .text("Cross Road Ghatlodia, Ahmedabad - 380063", 36, y + 27);

  // Middle - Factory
  doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.text)
     .text("Factory :", 222, y);

  doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted)
     .text("Shed No.6, Mahalaxmi Compound,", 222, y + 11)
     .text("Kothari Industrial Estate, Raikanpur,", 222, y + 19)
     .text("Opp., Khodal Hotel, Satej", 222, y + 27);

  // Right - Contact
  doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted)
     .text("+91 63589 58475", 407, y + 11)
     .text("www.intellisolar.in", 407, y + 19)
     .text("bd@intellisolar.in", 407, y + 27);

  // Vertical dividers only
  doc.moveTo(209, y).lineTo(209, y + 38)
     .lineWidth(0.55).strokeColor(COLORS.divider).stroke();

  doc.moveTo(394, y).lineTo(394, y + 38)
     .lineWidth(0.55).strokeColor(COLORS.divider).stroke();
};

const drawLine = (doc: PDFKit.PDFDocument, x1: number, y1: number, x2: number, y2: number, lineWidth = TABLE.innerLineWidth) => {
  doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(lineWidth).strokeColor(COLORS.border).stroke();
};

const drawCellText = (
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  {
    font = "Helvetica",
    fontSize = TABLE.fontSize,
    align = "left",
    lineGap = 0.1,
  }: {
    font?: string;
    fontSize?: number;
    align?: "left" | "center" | "right" | "justify";
    lineGap?: number;
  } = {},
) => {
  doc.font(font).fontSize(fontSize).fillColor(COLORS.text);
  const options: PageTextOptions = { width, align, lineGap };
  const contentHeight = doc.heightOfString(text, options);
  const top = y + Math.max(TABLE.cellPaddingY - 0.5, (height - contentHeight) / 2);
  doc.text(text, x, top, options);
};

const drawFirstPageTable = (doc: PDFKit.PDFDocument, data: WarrantyCertificateData, tableY: number) => {
  const tableX = FIRST_PAGE.tableX;
  const tableWidth = FIRST_PAGE.tableWidth;
  const labelW = TABLE.labelWidth;
  const serialW = TABLE.serialWidth;
  const makeW = TABLE.makeWidth;
  const warrantyW = tableWidth - labelW - serialW - makeW;
  const serialX = tableX + labelW;
  const makeX = serialX + serialW;
  const warrantyX = makeX + makeW;

  let y = tableY;
  const infoRows: Array<[string, string]> = [
    ["Customer Name", clean(data.customer_name)],
    ["Purchase Order No", clean(data.purchase_order_no)],
    ["Delivery Date", formatDate(data.delivery_date)],
  ];

  infoRows.forEach(([label, value]) => {
    drawLine(doc, tableX, y, tableX + tableWidth, y);
    drawCellText(doc, label, tableX + TABLE.cellPaddingX, y, labelW - TABLE.cellPaddingX * 2, TABLE.infoRowHeight, {
      font: "Helvetica-Bold",
      fontSize: TABLE.infoFontSize,
    });
    drawCellText(doc, value, serialX + TABLE.cellPaddingX, y, tableWidth - labelW - TABLE.cellPaddingX * 2, TABLE.infoRowHeight, {
      fontSize: TABLE.infoFontSize,
    });
    y += TABLE.infoRowHeight;
  });

  const headerY = y;
  drawLine(doc, tableX, y, tableX + tableWidth, y);
  drawCellText(doc, "Equipment Details", tableX + TABLE.cellPaddingX, y, labelW - TABLE.cellPaddingX * 2, TABLE.headerRowHeight, {
    font: "Helvetica-Bold",
    fontSize: TABLE.headerFontSize,
  });
  drawCellText(doc, "Sr. No.", serialX, y, serialW, TABLE.headerRowHeight, {
    font: "Helvetica-Bold",
    fontSize: TABLE.headerFontSize,
    align: "center",
  });
  drawCellText(doc, "Make", makeX, y, makeW, TABLE.headerRowHeight, {
    font: "Helvetica-Bold",
    fontSize: TABLE.headerFontSize,
    align: "center",
  });
  drawCellText(doc, "Warranty years", warrantyX, y, warrantyW, TABLE.headerRowHeight, {
    font: "Helvetica-Bold",
    fontSize: TABLE.headerFontSize,
    align: "center",
  });
  y += TABLE.headerRowHeight;

  const staticNames = [
    "Control Panel with Accessories",
    "HK Intellimon - IOT DCU",
    "HK Intellimon - IOT DCU",
  ];

  const rows = staticNames.map((itemName, index) => ({
    itemName,
    serial: normalizeMultiline(data.equipment_details?.[index]?.serial_number, "-"),
    make: "HKRP",
    warranty:
      normalizeMultiline(data.equipment_details?.[index]?.warranty_years, "") ||
      (index === 0
        ? `DCU & ROUTER WARRANTY IS OF ${String(data.warranty_years).replace(/\.0$/, "")} ${data.warranty_years === 1 ? "YEAR" : "YEARS"}.`
        : formatWarrantyYearsText(data.warranty_years)),
  }));

  rows.forEach((row, index) => {
    drawLine(doc, tableX, y, tableX + tableWidth, y);

    doc.font("Helvetica").fontSize(TABLE.fontSize);
    const itemHeight = doc.heightOfString(row.itemName, { width: labelW - TABLE.cellPaddingX * 2, lineGap: 0.1 });
    const serialHeight = doc.heightOfString(row.serial, { width: serialW - TABLE.cellPaddingX * 2, lineGap: 0.1 });
    const warrantyHeight = doc.heightOfString(row.warranty, { width: warrantyW - TABLE.cellPaddingX * 2, lineGap: 0.1 });
    const contentHeight = Math.max(itemHeight, serialHeight, warrantyHeight);
    const minHeight = index === 0 ? TABLE.firstDataMinHeight : TABLE.dataMinHeight;
    const rowHeight = Math.max(minHeight, contentHeight + TABLE.cellPaddingY * 2);

    drawCellText(doc, row.itemName, tableX + TABLE.cellPaddingX, y, labelW - TABLE.cellPaddingX * 2, rowHeight);
    drawCellText(doc, row.serial, serialX + TABLE.cellPaddingX, y, serialW - TABLE.cellPaddingX * 2, rowHeight);
    drawCellText(doc, row.make, makeX, y, makeW, rowHeight, { align: "center" });
    drawCellText(doc, row.warranty, warrantyX + TABLE.cellPaddingX, y, warrantyW - TABLE.cellPaddingX * 2, rowHeight);

    y += rowHeight;
  });

  drawLine(doc, tableX, y, tableX + tableWidth, y);
  drawLine(doc, serialX, tableY, serialX, y);
  drawLine(doc, makeX, headerY, makeX, y);
  drawLine(doc, warrantyX, headerY, warrantyX, y);
  doc.rect(tableX, tableY, tableWidth, y - tableY).lineWidth(TABLE.outerLineWidth).strokeColor(COLORS.border).stroke();
};

const drawFirstPage = (doc: PDFKit.PDFDocument, data: WarrantyCertificateData) => {
  drawFrame(doc);
  drawLogo(doc);

  drawPageHeading(doc, "STANDARD WARRANTY CERTIFICATE", FIRST_PAGE.titleY, 15);

  const intro =
    "Intellisolar Smart Solar Solution (A Division of HKRP Innovation LTD.) with registered office for this purpose at 1314 & 1315, Elite Magnum Bhuyangdev Cross Road, Opp. Utsav Elegance, Ghatlodia Ahmedabad Pin code : 380063, warranties that the make products HKRP do comply with the applicable technical requirements and quality standards and that those products are new. Intellisolar warranties the quality and performance of its supplied products under the following terms and conditions:";
  const introOptions: PageTextOptions = {
    width: FIRST_PAGE.introWidth,
    align: "justify",
    lineGap: 2.3,
  };
  doc.font("Helvetica").fontSize(9.1).fillColor(COLORS.text).text(intro, FIRST_PAGE.introX, FIRST_PAGE.introY, introOptions);

  const introHeight = textBlockHeight(doc, intro, "Helvetica", 9.1, introOptions);
  const tableY = FIRST_PAGE.introY + introHeight + FIRST_PAGE.tableTopGap;
  drawFirstPageTable(doc, data, tableY);

  drawFooter(doc);
};

const drawSecondPage = (doc: PDFKit.PDFDocument, data: WarrantyCertificateData) => {
  const yearsHeading = formatWarrantyYearsHeading(data.warranty_years);
  const yearsText = formatWarrantyYearsText(data.warranty_years);

  drawFrame(doc);
  drawLogo(doc);

  // ==================== TITLES - PERFECT LEFT ALIGNMENT ====================
  drawPageHeading(doc, "PRODUCT WARRANTY", 122, 13.5);

  doc.font("Helvetica-Bold").fontSize(11.5).fillColor(COLORS.text)
     .text("WARRANTY TERMS AND CONDITIONS", 36, 150, {   // Changed to 36
       width: PAGE_WIDTH - 72,   // Adjusted width
       align: "center"
     });

  // ==================== SECTION 1 ====================
  const sectionOneText = `1) For Intellisolar make Products: ${yearsHeading} Warranty against workmanship or materials`;

  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text(sectionOneText, 36, 177, { width: 514, lineGap: 1.1 });   // Changed to 36

  const sectionOneHeight = doc.heightOfString(sectionOneText, { width: 514, lineGap: 1.1 });

  // ==================== BODY TEXT ====================
  const bodyY = 177 + sectionOneHeight + 10;

  const bodyText = normalizeParagraphs([
    `Intellisolar warranties, for a period of ${yearsText} since the material is delivered from factory (Ex-Works Intellisolar), that the Intellisolar supplied products are free of any defects in workmanship or materials that might cause inadequate performance in proper conditions of use, installation and maintenance.`,

    `Should the purchased material fails to operate properly by the time the present Warranty is in force, due to the arising of defects on its workmanship or materials, Intellisolar will be obliged, depending on the arisen defect, to repair or to replace the defective material. The decision whether to repair or to replace the defective equipment will be held in every case only by Intellisolar.`,

    `The above mentioned warranty is offered by Intellisolar as standard Warranty for all its supplied hardware and software products. Intellisolar reserves the right to offer extended special Warranty conditions in different countries, according to their different technical and commercial conditions. In that case, these special conditions will be stated in a separate document.`,

    `The Warranty terms of this document are given by Intellisolar according to the following terms and conditions:`
  ]);

  doc.font("Helvetica").fontSize(9.1);
  doc.text(bodyText, 36, bodyY, {   // Changed to 36
    width: 514,
    align: "justify",
    lineGap: 2.3,
    paragraphGap: 1.5
  });

  const bodyHeight = doc.heightOfString(bodyText, {
    width: 514,
    align: "justify",
    lineGap: 2.3,
    paragraphGap: 2.5
  });

  // ==================== EXCLUSIONS SECTION ====================
  const exclusionsTitleY = bodyY + bodyHeight + 10;

  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text("2) Warranty Exclusions", 36, exclusionsTitleY, { width: 514 });   // Changed to 36

  const exclusionsTitleHeight = doc.heightOfString("2) Warranty Exclusions", { width: 514 });

  let currentY = exclusionsTitleY + exclusionsTitleHeight + 10;

  // a) intro line
  const aIntro = "a) Out of the scope of the present Warranty will be any damages and malfunctions which have their origin in:";
  doc.font("Helvetica").fontSize(9.1);
  doc.text(aIntro, 36, currentY, { width: 514, align: "justify", lineGap: 2.3 });   // Changed to 36
  const aIntroHeight = doc.heightOfString(aIntro, { width: 514, align: "justify", lineGap: 2.3 });
  currentY += aIntroHeight + 3;

  // Numbered list 1) to 9)
  const listItems = [
    "Accidents.",
    "Negligent, improper or inadequate use.",
    "Not following the use, installation and maintenance instructions given in the current End User Manual and in the Installation Manual of the respective model when they were purchased.",
    "Modifications or repairing attempts that were not been held by authorized personnel by the After Sales-Service department of Intellisolar.",
    "Damages due to surge, floods, plagues, earthquakes, third parties actions, or any other reasons different to the standard use conditions and that are out of the control of Intellisolar.",
    "Damages due to over voltages.",
    "Insufficient ventilation of the equipment.",
    "Inadequate transport conditions.",
    "Not compliance of the current mandatory installation standards."
  ];

  const labelX = 36;
  const textX = 36 + 22;

  for (let i = 0; i < listItems.length; i++) {
    const label = `    ${i + 1}) `;
    doc.text(label, labelX, currentY, { width: 28, align: "left" });

    const itemText = listItems[i];
    const itemOptions: PageTextOptions = { width: 514 - 28, align: "justify", lineGap: 2.3 };
    doc.text(itemText, textX, currentY, itemOptions);

    const itemHeight = doc.heightOfString(itemText, itemOptions);
    currentY += itemHeight + 1.2;
  }

  currentY += 8;

   // ==================== b, c, d, e - Second line starts exactly below first line text ====================
  const otherParagraphs = [
    "b) It will be also out of the scope of this Warranty any product with a serial number that has been manipulated or it is unreadable.",
    "c) All complaints concerning aesthetics will not be considered unless they mean a malfunction or a difference in performance compared to the one announced on the technical and commercial brochures of Intellisolar.",
    "d) The Warranty rights established on this document do not cover the shipping costs of the damaged products or parts when sending them to the factory to be repaired, neither when receiving them back. Also the labour costs due to dismantling of the damaged products and reinstallation of the repaired ones not covered by Intellisolar.",
    "e) Any other Warranty right not mentioned specifically on this document is out of the scope of this Warranty."
  ];

  const labelX1 = 36;           // Position of "b)", "c)", "d)"
  const textX2  = 36 + 12;      // Position where actual text starts (after "b) ")

  for (const para of otherParagraphs) {
    // Extract label and text
    const label = para.substring(0, 3);           // "b) ", "c) ", etc.
    const text  = para.substring(3).trim();       // Rest of the paragraph

    // Draw label ("b) ")
    doc.text(label, labelX1, currentY, { width: 22 });

    // Draw the paragraph text - all lines aligned at textX
    doc.text(text, textX2, currentY, {
      width: 514 - 22,
      align: "justify",
      lineGap: 2.3
    });

    const fullHeight = doc.heightOfString(text, {
      width: 514 - 22,
      align: "justify",
      lineGap: 2.3
    });

    currentY += fullHeight + 5;
  }

  drawFooter(doc);
};

const drawThirdPage = (doc: PDFKit.PDFDocument, data: WarrantyCertificateData) => {
  const yearsText = formatWarrantyYearsText(data.warranty_years);
  const monthsText = formatWarrantyMonthsText(data.warranty_years);

  drawFrame(doc);
  drawLogo(doc);

  // ==================== 3) CLAIMING OF THE WARRANTY RIGHTS ====================
  const claimTitle = "3)   Claiming of the Warranty Rights";
  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text(claimTitle, 36, 145, { width: 514 });   // Adjusted Y position for good gap after logo

  const claimTitleHeight = doc.heightOfString(claimTitle, { width: 514 });
  let currentY = 145 + claimTitleHeight + 14;     // Good breathing space

  // Claim Intro Paragraphs
  const claimIntroParagraphs = [
    `Warranty rights can be claimed during the ${yearsText} (for intellisolar-make) the present Warranty is in force and immediately after the failure detection, except for visible defects, in which case the claim shall be lodged within no more than two weeks after the Ex-Works delivery date and always prior to its installation.`,

    "Any customer or end user, that considers himself with enough good reasons to claim for the Warranty rights declared in this document, must proceed as follows:"
  ];

  doc.font("Helvetica").fontSize(9.1);
  for (const para of claimIntroParagraphs) {
    doc.text(para, 36, currentY, { width: 514, align: "justify", lineGap: 2.3 });
    currentY += doc.heightOfString(para, { width: 514, align: "justify", lineGap: 2.3 }) + 8;
  }

  // a), b), c) with hanging indent
  const claimPoints = [
    "a) Inform immediately by written document to the supplier, or to the authorized dealer, or to the after-sales department of Intellisolar. For that purpose, complaint attached with a copy of the purchase invoice and the delivery note, showing the date of acquisition and the serial number of the product should be sent to Intellisolar.",
    "b) Once the compliant is received by Intellisolar, the after sales Department will analyse it in accordance with the Warranty scope, and will inform the customer about the steps to be followed.",
    "c) Intellisolar will try to repair its supplied products within two weeks. Should this be not possible, Intellisolar will contact the customer in order to explain the reason of the delay and to communicate the estimated time to fix the issue."
  ];

  const labelX = 36;
  const textX = 36 + 12;

  for (const point of claimPoints) {
    const label = point.substring(0, 3);
    const text = point.substring(3).trim();

    doc.text(label, labelX, currentY, { width: 22 });
    doc.text(text, textX, currentY, { width: 514 - 22, align: "justify", lineGap: 2.3 });

    const height = doc.heightOfString(text, { width: 514 - 22, align: "justify", lineGap: 2.3 });
    currentY += height + 7.5;
  }

  // ==================== 4) MANUFACTURER RESPONSIBILITY LIMITATIONS ====================
  const limitsTitleY = currentY + 16;

  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text("4) Manufacturer responsibility limitations", 36, limitsTitleY, { width: 514 });

  const limitsTitleHeight = doc.heightOfString("4) Manufacturer responsibility limitations", { width: 514 });
  currentY = limitsTitleY + limitsTitleHeight + 11;

  doc.font("Helvetica").fontSize(9.1);

  const limitsPoints = [
    "a) Intellisolar will not be responsible to the customer, neither directly nor indirectly, by the non-observance or delay in its Warranty commitments, due to any unforeseeable event such as cases of Force Majeure.",
    "b) The responsibility of Intellisolar derived from the present Warranty will be limited to the commitments detailed here above and to the amount paid in the purchase order by the customer. There exists no liability of any kind to Intellisolar for indirect, special or consequential damage or loss, including but not limited to loss of profits or revenues, loss of use of the Equipment, loss of production, cost of substitute equipment, facilities or services, downtime costs, third parties claims, cost of capital, or any other kind of financial loss."
  ];

  for (const point of limitsPoints) {
    const label = point.substring(0, 3);
    const text = point.substring(3).trim();

    doc.text(label, labelX, currentY, { width: 22 });
    doc.text(text, textX, currentY, { width: 514 - 22, align: "justify", lineGap: 2.3 });

    const height = doc.heightOfString(text, { width: 514 - 22, align: "justify", lineGap: 2.3 });
    currentY += height + 7.5;
  }

  // ==================== 5) DATE OF VALIDITY ====================
  const validityTitleY = currentY + 18;

  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text("5) Date of validity of this document", 36, validityTitleY, { width: 514 });

  const validityTitleHeight = doc.heightOfString("5) Date of validity of this document", { width: 514 });
  currentY = validityTitleY + validityTitleHeight + 11;

  const validityText = "This Warranty document is valid from the date of its edition (Jan 2022) and will be applicable to all the IntelliSolar supplied products, from that date and until the date of a new edition, which will be published on IntelliSolar's web page (support@intellisolar.in).";

  doc.font("Helvetica").fontSize(9.1);
  doc.text(validityText, 36, currentY, { width: 514, align: "justify", lineGap: 2.3 });
  currentY += doc.heightOfString(validityText, { width: 514, align: "justify", lineGap: 2.3 }) + 18;

  // ==================== 6) SYSTEM WARRANTY ====================
  doc.font("Helvetica-Bold").fontSize(9.85);
  doc.text("6) Warranty of Intellisolar-make system:", 36, currentY, { width: 514 });

  const systemTitleHeight = doc.heightOfString("6) Warranty of Intellisolar-make system:", { width: 514 });
  currentY += systemTitleHeight + 10;

  doc.font("Helvetica").fontSize(9.1);
  doc.text(`Supplied products carry a standard ${monthsText} warranty, starting from the date of delivery, provided by OEM, against the manufacturing defects only.`, 
           36, currentY, { width: 514, align: "justify", lineGap: 2.3 });

  drawFooter(doc);
};

export const generateWarrantyCertificatePdfBuffer = async (data: WarrantyCertificateData): Promise<Buffer> =>
  new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: PAGE_MARGIN,
      autoFirstPage: false,
      compress: false,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.addPage({ size: "A4", margin: PAGE_MARGIN });
    drawFirstPage(doc, data);

    doc.addPage({ size: "A4", margin: PAGE_MARGIN });
    drawSecondPage(doc, data);

    doc.addPage({ size: "A4", margin: PAGE_MARGIN });
    drawThirdPage(doc, data);

    doc.end();
  });
