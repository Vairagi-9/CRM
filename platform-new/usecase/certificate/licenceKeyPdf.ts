// import PDFDocument from "pdfkit";
// import fs from "node:fs";
// import path from "node:path";
// import { fileURLToPath } from "node:url";
// import { LICENCE_KEY_STATIC_DATA } from "./licenceKeyStaticData";
// import { cleanMultilineText, formatCertificateDate } from "./licenceKeyHelpers";

// const PAGE_WIDTH = 595.28;
// const PAGE_HEIGHT = 841.89;
// const PAGE_MARGIN_X = 40;
// const ORANGE = "#f58220";
// const TEXT = "#1f2937";
// const SUBTLE = "#4b5563";

// const moduleDir = path.dirname(fileURLToPath(import.meta.url));

// const resolvePath = (...candidates: string[]) =>
//   candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];

// const resolveAssetPath = (fileName: string) =>
//   resolvePath(
//     path.resolve(moduleDir, "../../assets/certificate-templates", fileName),
//     path.resolve(moduleDir, "../../../assets/certificate-templates", fileName),
//   );

// const LOGO_PATH = resolveAssetPath("intellisolar-logo.png");
// const FONT_REGULAR = resolvePath(
//   "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
//   "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
// );
// const FONT_BOLD = resolvePath(
//   "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
//   "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
// );

// type LicenceKeyCertificateData = {
//   date: string | Date;
//   client_name: string;
//   address: string;
//   contact_email: string;
//   phone_number: string;
//   software_name: string;
//   license_key: string;
//   number_of_users_licensed: string;
//   valid_until: string;
//   terms_and_conditions: string[];
//   authorized_by: {
//     company_name: string;
//     email: string;
//     address_lines: string[];
//   };
// };

// const registerFonts = (doc: PDFKit.PDFDocument) => {
//   doc.registerFont("LicenceRegular", FONT_REGULAR);
//   doc.registerFont("LicenceBold", FONT_BOLD);
// };

// const drawLogo = (doc: PDFKit.PDFDocument) => {
//   if (fs.existsSync(LOGO_PATH)) {
//     doc.image(LOGO_PATH, PAGE_MARGIN_X, 26, { width: 515 });
//   }
// };

// const drawFooter = (doc: PDFKit.PDFDocument) => {
//   const footerY = PAGE_HEIGHT - 88;
//   const officeX = PAGE_MARGIN_X;
//   const factoryX = 245;
//   const contactX = 438;

//   doc
//     .moveTo(PAGE_MARGIN_X, footerY - 12)
//     .lineTo(PAGE_WIDTH - PAGE_MARGIN_X, footerY - 12)
//     .lineWidth(1.2)
//     .strokeColor(ORANGE)
//     .stroke();

//   doc.font("LicenceBold").fontSize(7.2).fillColor(TEXT).text(
//     LICENCE_KEY_STATIC_DATA.footer.office_title,
//     officeX,
//     footerY,
//   );
//   doc.font("LicenceRegular").fontSize(6.4).fillColor(SUBTLE);
//   LICENCE_KEY_STATIC_DATA.footer.office_lines.forEach((line, index) => {
//     doc.text(line, officeX, footerY + 10 + index * 9);
//   });

//   doc.font("LicenceBold").fontSize(7.2).fillColor(TEXT).text(
//     LICENCE_KEY_STATIC_DATA.footer.factory_title,
//     factoryX,
//     footerY,
//   );
//   doc.font("LicenceRegular").fontSize(6.4).fillColor(SUBTLE);
//   LICENCE_KEY_STATIC_DATA.footer.factory_lines.forEach((line, index) => {
//     doc.text(line, factoryX, footerY + 10 + index * 9);
//   });

//   doc.font("LicenceRegular").fontSize(6.4).fillColor(SUBTLE);
//   LICENCE_KEY_STATIC_DATA.footer.contact_lines.forEach((line, index) => {
//     doc.text(line, contactX, footerY + 10 + index * 9);
//   });

//   doc
//     .moveTo(230, footerY)
//     .lineTo(230, footerY + 28)
//     .lineWidth(0.5)
//     .strokeColor("#9ca3af")
//     .stroke();
//   doc
//     .moveTo(425, footerY)
//     .lineTo(425, footerY + 28)
//     .lineWidth(0.5)
//     .strokeColor("#9ca3af")
//     .stroke();
// };

// const drawLabelValue = ({
//   doc,
//   y,
//   label,
//   value,
// }: {
//   doc: PDFKit.PDFDocument;
//   y: number;
//   label: string;
//   value: string;
// }) => {
//   doc.font("LicenceBold").fontSize(11).fillColor(TEXT).text(`${label}:`, PAGE_MARGIN_X, y);
//   doc.font("LicenceRegular").fontSize(11).fillColor(TEXT).text(value, 190, y, {
//     width: PAGE_WIDTH - 190 - PAGE_MARGIN_X,
//   });
// };

// export const generateLicenceKeyPdfBuffer = async (
//   data: LicenceKeyCertificateData,
// ) =>
//   new Promise<Buffer>((resolve, reject) => {
//     const doc = new PDFDocument({ size: "A4", margin: 0 });
//     const chunks: Buffer[] = [];

//     doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
//     doc.on("end", () => resolve(Buffer.concat(chunks)));
//     doc.on("error", reject);

//     registerFonts(doc);
//     drawLogo(doc);

//     doc
//       .font("LicenceRegular")
//       .fontSize(11)
//       .fillColor(TEXT)
//       .text(`Date: ${formatCertificateDate(data.date)}`, PAGE_WIDTH - 180, 168, {
//         width: 140,
//         align: "right",
//       });

//     let y = 220;

//     doc
//       .font("LicenceBold")
//       .fontSize(15)
//       .fillColor(TEXT)
//       .text("Client Information:", PAGE_MARGIN_X, y);
//     y += 30;

//     drawLabelValue({ doc, y, label: "Client Name", value: data.client_name || "-" });
//     y += 28;

//     doc.font("LicenceBold").fontSize(11).fillColor(TEXT).text("Address:", PAGE_MARGIN_X, y);
//     doc.font("LicenceRegular").fontSize(11).fillColor(TEXT).text(
//       cleanMultilineText(data.address, "-"),
//       190,
//       y,
//       {
//         width: PAGE_WIDTH - 190 - PAGE_MARGIN_X,
//         lineGap: 3,
//       },
//     );
//     y = Math.max(y + 28, doc.y + 12);

//     drawLabelValue({ doc, y, label: "Contact Email", value: data.contact_email || "-" });
//     y += 28;
//     drawLabelValue({ doc, y, label: "Phone Number", value: data.phone_number || "-" });
//     y += 52;

//     doc
//       .font("LicenceBold")
//       .fontSize(15)
//       .fillColor(TEXT)
//       .text("SCADA License Information:", PAGE_MARGIN_X, y);
//     y += 30;

//     drawLabelValue({ doc, y, label: "Software Name", value: data.software_name });
//     y += 28;
//     drawLabelValue({ doc, y, label: "License Key", value: data.license_key });
//     y += 28;
//     drawLabelValue({
//       doc,
//       y,
//       label: "Number of Users Licensed",
//       value: data.number_of_users_licensed,
//     });
//     y += 28;
//     drawLabelValue({ doc, y, label: "Valid Until", value: data.valid_until });
//     y += 52;

//     doc
//       .font("LicenceBold")
//       .fontSize(15)
//       .fillColor(TEXT)
//       .text("Terms and Conditions:", PAGE_MARGIN_X, y);
//     y += 28;

//     data.terms_and_conditions.forEach((term) => {
//       doc.font("LicenceRegular").fontSize(10.5).fillColor(TEXT).text(`• ${term}`, PAGE_MARGIN_X + 8, y, {
//         width: PAGE_WIDTH - PAGE_MARGIN_X * 2 - 8,
//         lineGap: 3,
//       });
//       y = doc.y + 8;
//     });

//     y += 12;
//     doc
//       .font("LicenceBold")
//       .fontSize(15)
//       .fillColor(TEXT)
//       .text("Authorized By:", PAGE_MARGIN_X, y);
//     y += 30;

//     drawLabelValue({
//       doc,
//       y,
//       label: "Company Name",
//       value: data.authorized_by.company_name,
//     });
//     y += 28;

//     doc.font("LicenceBold").fontSize(11).fillColor(TEXT).text("Address:", PAGE_MARGIN_X, y);
//     doc.font("LicenceRegular").fontSize(11).fillColor(TEXT).text(
//       data.authorized_by.address_lines.join("\n"),
//       190,
//       y,
//       {
//         width: PAGE_WIDTH - 190 - PAGE_MARGIN_X,
//         lineGap: 3,
//       },
//     );
//     y = doc.y + 12;

//     drawLabelValue({
//       doc,
//       y,
//       label: "Email",
//       value: data.authorized_by.email,
//     });

//     drawFooter(doc);
//     doc.end();
//   });

import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";
import { LICENCE_KEY_STATIC_DATA } from "./licenceKeyStaticData";
import { cleanMultilineText, formatCertificateDate } from "./licenceKeyHelpers";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN_X = 36; // Match warranty certificate margin
const ORANGE = "#f58220";
const TEXT = "#111111"; // Match warranty certificate text color
const SUBTLE = "#4a4a4a"; // Match warranty certificate muted color
const BORDER_COLOR = "#5d7086"; // Match warranty certificate frame color

const LEFT_BORDER_X = 22; // Match warranty certificate frame position

// Logo dimensions: 1241x526px, aspect ratio 0.4238
// Rendered: width 180pt → height ~76.3pt (match warranty)
const LOGO_Y = 28; // Match warranty certificate logo position
const LOGO_WIDTH = 180; // Match warranty certificate logo width
const LOGO_HEIGHT = LOGO_WIDTH * (526 / 1241); // ~76.3pt

// Footer starts at this Y; border runs full height from top to here
const FOOTER_Y = PAGE_HEIGHT - 70; // Match warranty certificate footer position

// 1.15 line spacing helper: returns the lineGap value for a given fontSize
const lineGap = (fontSize: number) => fontSize * 0.15;

// Inter-field vertical step for single-line rows at a given fontSize
const fieldStep = (fontSize: number) => Math.ceil(fontSize * 1.15) + 6;


const resolvePath = (...candidates: string[]) =>
  candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];

const resolveAssetPath = (fileName: string) =>
  resolvePath(
    path.resolve(__dirname, "../../assets/certificate-templates", fileName),
    path.resolve(__dirname, "../../../assets/certificate-templates", fileName),
  );

const LOGO_PATH = resolveAssetPath("intellisolar-logo.png");
const FONT_REGULAR = resolvePath(
  "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
);
const FONT_BOLD = resolvePath(
  "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
);

type LicenceKeyCertificateData = {
  date: string | Date;
  client_name: string;
  address: string;
  contact_email: string;
  phone_number: string;
  software_name: string;
  license_key: string;
  number_of_users_licensed: string;
  valid_until: string;
  terms_and_conditions: string[];
  authorized_by: {
    company_name: string;
    email: string;
    address_lines: string[];
  };
};

const registerFonts = (doc: PDFKit.PDFDocument) => {
  // Use Helvetica (built-in) to match warranty certificate
  // No custom font registration needed
};

// Frame border - L-shaped like warranty certificate
const drawPageBorders = (doc: PDFKit.PDFDocument) => {
  // Left vertical line + bottom horizontal line (L-shape)
  doc
    .moveTo(LEFT_BORDER_X, 20)
    .lineTo(LEFT_BORDER_X, PAGE_HEIGHT - 20)
    .lineTo(PAGE_WIDTH - LEFT_BORDER_X, PAGE_HEIGHT - 20)
    .lineWidth(1)
    .strokeColor(BORDER_COLOR)
    .stroke();
};

// Logo — image already contains "Smart Solar Solutions" + "(A Division of HKRP Innovations Ltd.)"
// so we do NOT draw any subtitle text separately
const drawLogo = (doc: PDFKit.PDFDocument) => {
  if (fs.existsSync(LOGO_PATH)) {
    doc.image(LOGO_PATH, PAGE_MARGIN_X, LOGO_Y, { width: LOGO_WIDTH });
  }
};

// Footer: three columns — office | factory | contact (match warranty style)
const drawFooter = (doc: PDFKit.PDFDocument) => {
  const y = FOOTER_Y;
  const dividerColor = "#9a9a9a";

  // Left - CORPORATE OFFICE
  doc.font("Helvetica-Bold").fontSize(9).fillColor(TEXT)
     .text('"CORPORATE OFFICE"', 36, y);

  doc.font("Helvetica").fontSize(8).fillColor(SUBTLE)
     .text("1314 & 1315 Elite Magnum,", 36, y + 11)
     .text("Opposite Utsav Elegance Bhuyangdev,", 36, y + 19)
     .text("Cross Road Ghatlodia, Ahmedabad - 380063", 36, y + 27);

  // Middle - Factory
  doc.font("Helvetica-Bold").fontSize(9).fillColor(TEXT)
     .text("Factory :", 222, y);

  doc.font("Helvetica").fontSize(8).fillColor(SUBTLE)
     .text("Shed No.6, Mahalaxmi Compound,", 222, y + 11)
     .text("Kothari Industrial Estate, Raikanpur,", 222, y + 19)
     .text("Opp., Khodal Hotel, Satej", 222, y + 27);

  // Right - Contact
  doc.font("Helvetica").fontSize(8).fillColor(SUBTLE)
     .text("+91 63589 58475", 407, y + 11)
     .text("www.intellisolar.in", 407, y + 19)
     .text("bd@intellisolar.in", 407, y + 27);

  // Vertical dividers
  doc.moveTo(209, y).lineTo(209, y + 38)
     .lineWidth(0.55).strokeColor(dividerColor).stroke();

  doc.moveTo(394, y).lineTo(394, y + 38)
     .lineWidth(0.55).strokeColor(dividerColor).stroke();
};

// Orange bold section heading (match warranty style)
const drawSectionHeader = (doc: PDFKit.PDFDocument, title: string, y: number) => {
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor(ORANGE)
    .text(title, PAGE_MARGIN_X, y, { lineGap: lineGap(13) });
};

// Bold label + regular value on same line, 1.15 line spacing
const drawLabelValue = ({
  doc,
  y,
  label,
  value,
  fontSize = 10.5,
}: {
  doc: PDFKit.PDFDocument;
  y: number;
  label: string;
  value: string;
  fontSize?: number;
}) => {
  const labelText = `${label}: `;
  doc.font("Helvetica-Bold").fontSize(fontSize).fillColor(TEXT);
  const labelWidth = doc.widthOfString(labelText);
  doc.text(labelText, PAGE_MARGIN_X, y, { lineGap: lineGap(fontSize) });
  doc
    .font("Helvetica")
    .fontSize(fontSize)
    .fillColor(TEXT)
    .text(value || "-", PAGE_MARGIN_X + labelWidth, y, {
      width: PAGE_WIDTH - PAGE_MARGIN_X - (PAGE_MARGIN_X + labelWidth),
      lineGap: lineGap(fontSize),
    });
};

export const generateLicenceKeyPdfBuffer = async (
  data: LicenceKeyCertificateData,
) =>
  new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 0 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    registerFonts(doc);
    drawPageBorders(doc);
    drawLogo(doc);

    // ── Date — top right, aligned to bottom of logo ──────────
    const dateStr = formatCertificateDate(data.date);
    const dateFontSize = 10.5;
    const dateY = LOGO_Y + LOGO_HEIGHT - dateFontSize; // Align baseline to logo bottom
    
    doc.font("Helvetica-Bold").fontSize(dateFontSize).fillColor(ORANGE);
    const dateLabelW = doc.widthOfString("Date: ");
    doc.text("Date: ", PAGE_WIDTH - 150, dateY, { lineGap: lineGap(dateFontSize) });
    doc
      .font("Helvetica")
      .fontSize(dateFontSize)
      .fillColor(TEXT)
      .text(dateStr, PAGE_WIDTH - 150 + dateLabelW, dateY, { lineGap: lineGap(dateFontSize) });

    // Content starts below the logo with proper spacing
    const CONTENT_START_Y = LOGO_Y + LOGO_HEIGHT + 28; // 28pt gap after logo for better spacing
    let y = CONTENT_START_Y;
    const BODY_FS = 10.5; // body font size
    const SECTION_GAP = 20; // gap before each new section
    const FIELD_STEP = fieldStep(BODY_FS); // ~19px between single-line fields

    // ── Client Information ──────────────────────────────────────
    drawSectionHeader(doc, "Client Information:", y);
    y += fieldStep(13);

    drawLabelValue({ doc, y, label: "Client Name", value: data.client_name || "-" });
    y += FIELD_STEP;

    doc
      .font("Helvetica-Bold")
      .fontSize(BODY_FS)
      .fillColor(TEXT)
      .text("Address:", PAGE_MARGIN_X, y, { lineGap: lineGap(BODY_FS) });
    y += fieldStep(BODY_FS) - 4;

    doc
      .font("Helvetica")
      .fontSize(BODY_FS)
      .fillColor(TEXT)
      .text(cleanMultilineText(data.address, "-"), PAGE_MARGIN_X, y, {
        width: PAGE_WIDTH - PAGE_MARGIN_X * 2,
        lineGap: lineGap(BODY_FS),
      });
    y = doc.y + 6;

    drawLabelValue({ doc, y, label: "Contact Email", value: data.contact_email || "-" });
    y += FIELD_STEP;
    drawLabelValue({ doc, y, label: "Phone Number", value: data.phone_number || "-" });
    y += SECTION_GAP + FIELD_STEP;

    // ── SCADA License Information ───────────────────────────────
    drawSectionHeader(doc, "SCADA License Information:", y);
    y += fieldStep(13);

    drawLabelValue({ doc, y, label: "Software Name", value: data.software_name });
    y += FIELD_STEP;
    drawLabelValue({ doc, y, label: "License Key", value: data.license_key });
    y += FIELD_STEP;
    drawLabelValue({
      doc,
      y,
      label: "Number of Users Licensed",
      value: data.number_of_users_licensed,
    });
    y += FIELD_STEP;
    drawLabelValue({ doc, y, label: "Valid Until", value: data.valid_until });
    y += SECTION_GAP + FIELD_STEP;

    // ── Terms and Conditions ────────────────────────────────────
    drawSectionHeader(doc, "Terms and Conditions:", y);
    y += fieldStep(13);

    data.terms_and_conditions.forEach((term) => {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(TEXT)
        .text(`• ${term}`, PAGE_MARGIN_X + 4, y, {
          width: PAGE_WIDTH - PAGE_MARGIN_X * 2 - 4,
          lineGap: lineGap(10),
        });
      y = doc.y + 5;
    });

    y += SECTION_GAP;

    // ── Authorized By ───────────────────────────────────────────
    drawSectionHeader(doc, "Authorized By:", y);
    y += fieldStep(13);

    drawLabelValue({
      doc,
      y,
      label: "Company Name",
      value: data.authorized_by.company_name,
    });
    y += FIELD_STEP;

    doc
      .font("Helvetica-Bold")
      .fontSize(BODY_FS)
      .fillColor(TEXT)
      .text("Address:", PAGE_MARGIN_X, y, { lineGap: lineGap(BODY_FS) });
    y += fieldStep(BODY_FS) - 4;

    doc
      .font("Helvetica")
      .fontSize(BODY_FS)
      .fillColor(TEXT)
      .text(data.authorized_by.address_lines.join("\n"), PAGE_MARGIN_X, y, {
        width: PAGE_WIDTH - PAGE_MARGIN_X * 2,
        lineGap: lineGap(BODY_FS),
      });
    y = doc.y + 6;

    // Email: bold label + blue value
    const emailLabel = "Email: ";
    doc.font("Helvetica-Bold").fontSize(BODY_FS).fillColor(TEXT);
    const emailLabelW = doc.widthOfString(emailLabel);
    doc.text(emailLabel, PAGE_MARGIN_X, y, { lineGap: lineGap(BODY_FS) });
    doc
      .font("Helvetica")
      .fontSize(BODY_FS)
      .fillColor("#2563eb")
      .text(data.authorized_by.email, PAGE_MARGIN_X + emailLabelW, y, {
        lineGap: lineGap(BODY_FS),
      });

    drawFooter(doc);
    doc.end();
  });
