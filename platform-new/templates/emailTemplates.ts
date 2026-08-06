import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const CRM_DASHBOARD_URL = "http://crm.intellisolar.in/";

const renderList = (
  items: Array<Record<string, any>>,
  emptyLabel: string,
  itemRenderer: (item: Record<string, any>) => string,
) => {
  if (!items.length) {
    return `<div class="empty-state">${escapeHtml(emptyLabel)}</div>`;
  }

  return `
    <ul class="list">
      ${items.map((item) => `<li>${itemRenderer(item)}</li>`).join("")}
    </ul>
  `;
};

const getEmailBrandLogoUrl = () => {
  const explicitLogoUrl = process.env.EMAIL_BRAND_LOGO_URL?.trim();
  if (explicitLogoUrl) {
    return explicitLogoUrl;
  }

  const candidatePaths = [
    path.resolve(__dirname, "White Logo.webp"),
    path.resolve(process.cwd(), "templates", "White Logo.webp"),
    path.resolve(process.cwd(), "platform-new", "templates", "White Logo.webp"),
  ];

  const logoPath = candidatePaths.find((candidatePath) => fs.existsSync(candidatePath));
  if (!logoPath) {
    return "";
  }

  const extension = path.extname(logoPath).toLowerCase();
  const mimeType = extension === ".webp" ? "image/webp" : extension === ".png" ? "image/png" : "application/octet-stream";

  return `data:${mimeType};base64,${fs.readFileSync(logoPath).toString("base64")}`;
};

const createEmailLayout = ({
  title,
  subtitle,
  body,
  footer,
}: {
  title: string;
  subtitle: string;
  body: string;
  footer: string;
}) => {
  const safeBrandLogoUrl = escapeHtml(getEmailBrandLogoUrl());

  return `<!DOCTYPE html>
<html bgcolor="#ffffff" style="background-color:#ffffff;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(title)}</title>
<style>
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }
  body, table, td, p, a, div, span {
    margin: 0;
    padding: 0;
    border: 0;
    font-family: Arial, Helvetica, sans-serif;
  }
  body {
    background-color: #ffffff !important;
    color: #111111;
    -webkit-text-size-adjust: 100%;
    -ms-text-size-adjust: 100%;
  }
  img {
    max-width: 100% !important;
    height: auto !important;
    display: block;
  }
  .ExternalClass, .ReadMsgBody {
    width: 100%;
    background-color: #ffffff;
  }
  .wrapper {
    width: 100%;
    background-color: #ffffff !important;
    padding: 20px 0;
  }
  .container {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    background-color: #ffffff !important;
    border: 0;
    border-radius: 16px;
    overflow: hidden;
  }
  .hero {
    background-color: #ea7425 !important;
  }
  .hero-table {
    width: 100%;
    background-color: #ea7425 !important;
  }
  .hero-table td {
    vertical-align: top;
    background-color: #ea7425 !important;
  }
  .hero-copy {
    padding: 24px 20px 20px 28px;
  }
  .hero-copy h1 {
    font-size: 24px;
    line-height: 1.2;
    color: #ffffff !important;
    margin: 0 0 6px;
  }
  .hero-copy p {
    font-size: 14px;
    line-height: 1.5;
    color: #fff4ea !important;
    margin: 0;
  }
  .hero-brand {
    padding: 20px 28px 20px 20px;
    text-align: right;
  }
  .brand-logo {
    width: 110px;
    height: auto;
    border: 0;
  }
  @media (prefers-color-scheme: dark) {
    body {
      background-color: #000000 !important;
      color: #ffffff !important;
    }
    .ExternalClass, .ReadMsgBody, .wrapper {
      background-color: #000000 !important;
    }
    .container, .content, .footer {
      background-color: #111111 !important;
    }
    .panel {
      background-color: #1e1e1e !important;
    }
    .body-copy, .callout {
      color: #f5f5f5 !important;
    }
    .muted {
      color: #a3a3a3 !important;
    }
    .content {
      border-color: #9b3300 !important;
    }
    .highlight {
      color: #ffffff !important;
    }
    .hero, .hero-table, .hero-table td, .hero-copy, .hero-brand {
      background-color: #ea7425 !important;
    }
    .brand-logo {
      filter: brightness(1) !important;
    }
  }
  .content {
    padding: 28px 28px 34px;
    background-color: #ffffff !important;
    border-left: 1px solid #ea7425;
    border-right: 1px solid #ea7425;
    border-bottom: 1px solid #ea7425;
    border-radius: 0 0 16px 16px;
  }
  .panel {
    background-color: #f8f8f8 !important;
    border: 0;
    border-radius: 12px;
    padding: 18px;
  }
  .panel + .panel {
    margin-top: 16px;
  }
  .panel,
  .callout,
  .list li {
    word-break: break-word;
  }
  .body-copy {
    margin: 0 0 16px;
    font-size: 14px;
    line-height: 1.7;
    color: #111111 !important;
  }
  .body-copy:last-child {
    margin-bottom: 0;
  }
  .callout {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    font-size: 14px;
    line-height: 1.6;
    color: #111111 !important;
  }
  .muted {
    font-size: 12px;
    color: #6b7280 !important;
  }
  .highlight {
    color: #111111 !important;
    font-weight: 700;
  }
  .link {
    color: #ea7425 !important;
    word-break: break-all;
  }
  .cta {
    text-align: center;
    margin-top: 22px;
  }
  .cta a {
    display: inline-block;
    background-color: #ea7425 !important;
    color: #ffffff !important;
    text-decoration: none;
    font-weight: 700;
    font-size: 15px;
    padding: 12px 28px;
    border-radius: 40px;
  }
  .footer {
    background-color: #ffffff !important;
    padding: 0 28px 24px;
    text-align: center;
    font-size: 12px;
    color: #6b7280 !important;
  }
  @media only screen and (max-width: 600px) {
    .wrapper {
      padding: 12px 0 !important;
    }
    .container {
      width: 100% !important;
      border-radius: 0 !important;
    }
    .hero-copy, .hero-brand {
      display: table-cell !important;
      width: auto !important;
    }
    .hero-copy {
      padding: 20px 12px 20px 20px;
    }
    .hero-brand {
      padding: 20px 20px 20px 12px;
    }
    .brand-logo {
      width: 130px !important;
    }
    .content {
      padding: 20px 16px !important;
    }
    .panel {
      padding: 16px !important;
    }
    .callout {
      padding: 12px 14px !important;
    }
    .cta a {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
      text-align: center !important;
    }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#ffffff;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; min-height:100%;" bgcolor="#ffffff">
<tr><td style="background-color:#ffffff; padding:20px 0;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
  <tr>
    <td align="center" bgcolor="#ffffff" style="background-color:#ffffff; padding:20px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:720px; background-color:#ffffff; border-radius:16px; overflow:hidden;" bgcolor="#ffffff">
        <tr>
          <td style="background-color:#ea7425; padding:0;" bgcolor="#ea7425">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ea7425" style="background-color:#ea7425;">
              <tr>
                <td style="background-color:#ea7425; vertical-align:top; padding:24px 20px 20px 28px;" bgcolor="#ea7425" valign="top">
                  <h1 style="color:#ffffff !important; margin:0 0 6px; font-size:24px; font-family:Arial,Helvetica,sans-serif;">${escapeHtml(title)}</h1>
                  <p style="color:#fff4ea !important; margin:0; font-size:14px; font-family:Arial,Helvetica,sans-serif;">${subtitle}</p>
                </td>
                <td style="background-color:#ea7425; vertical-align:top; text-align:right; padding:20px 28px 20px 20px;" bgcolor="#ea7425" valign="top" align="right">
                  <img src="${safeBrandLogoUrl}" alt="Intellisolar" width="110" style="width:110px; height:auto; border:0; display:block;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
        <td class="content" style="background-color:#ffffff; padding:28px 28px 34px;" bgcolor="#ffffff">
            ${body}
          </td>
        </tr>
        <tr>
          <td style="background-color:#ffffff; padding:0 28px 24px; text-align:center; font-size:12px; color:#6b7280; font-family:Arial,Helvetica,sans-serif;" bgcolor="#ffffff" align="center">${escapeHtml(footer)}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</td></tr>
</table>
</body>
</html>`;
};

const createActionEmail = ({
  title,
  subtitle,
  intro,
  ctaLabel,
  ctaUrl,
  footer,
  panels = [],
  postscript,
}: {
  title: string;
  subtitle: string;
  intro: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footer: string;
  panels?: string[];
  postscript?: string;
}) => {
  const panelMarkup = [
    `<div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px;" bgcolor="#f8f8f8"><p class="body-copy" style="margin:0; font-size:14px; line-height:1.7; color:#111111;">${intro}</p></div>`,
    ...panels.filter(Boolean).map(
      (panel) =>
        `<div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px;" bgcolor="#f8f8f8">${panel}</div>`,
    ),
  ].join("");

  const ctaMarkup =
    ctaLabel && ctaUrl
      ? `<div class="cta" style="text-align:center; margin-top:22px;"><a href="${escapeHtml(
          ctaUrl,
        )}" style="display:inline-block; background-color:#ea7425 !important; color:#ffffff !important; text-decoration:none; font-weight:700; font-size:15px; padding:12px 28px; border-radius:40px;">${escapeHtml(
          ctaLabel,
        )}</a></div>`
      : "";

  const postscriptMarkup = postscript
    ? `<p class="body-copy muted" style="margin:18px 0 0; font-size:12px; line-height:1.6; color:#6b7280;">${postscript}</p>`
    : "";

  return createEmailLayout({
    title,
    subtitle,
    body: `${panelMarkup}${ctaMarkup}${postscriptMarkup}`,
    footer,
  });
};

const getSalesTargetPeriodLabel = (row: Record<string, any>) => {
  const periodType = String(row.period_type || "").toLowerCase();
  const startDate = escapeHtml(row.start_date || "-");
  const endDate = escapeHtml(row.end_date || "-");

  if (periodType === "quarter") {
    return `Quarter ${escapeHtml(row.quarter_number ?? "-")} · ${startDate} to ${endDate}`;
  }

  if (periodType === "month") {
    const monthLabel = escapeHtml(row.month_name || row.report_name || "Month");
    return `${monthLabel} · ${startDate} to ${endDate}`;
  }

  return `Week ${escapeHtml(row.week_number ?? "-")} · ${startDate} to ${endDate}`;
};

export const emailTemplates = {
  forgotPassword: (resetLink: string) => {
    const safeLink = escapeHtml(resetLink);
    return {
      subject: "Reset Your Password - CRM Platform",
      html: createActionEmail({
        title: "Reset Your Password",
        subtitle:
          "You requested to reset your password. Click the button below to proceed.",
        intro:
          'This link will expire in <span class="highlight">1 hour</span>. If you did not request this, you can safely ignore this email.',
        ctaLabel: "Reset Password",
        ctaUrl: resetLink,
        footer: "This is an automated message, please do not reply.",
        panels: [
          `<div class="callout" style="background-color:#f5f5f5; border:0; border-radius:10px; padding:14px 16px; font-size:14px; line-height:1.6; color:#111111;" bgcolor="#f5f5f5">Reset link: <span class="link" style="color:#ea7425 !important; word-break:break-all;">${safeLink}</span></div>`,
        ],
      }),
      text: `Reset your password using this link (valid for 1 hour): ${resetLink}`,
    };
  },

  welcomeEmail: (name: string, verificationLink: string) => {
    const safeName = escapeHtml(name || "there");
    const safeLink = escapeHtml(verificationLink);
    return {
      subject: "Welcome to CRM Platform - Verify Your Email",
      html: createActionEmail({
        title: "Welcome to CRM Platform!",
        subtitle: `Hello <span class="highlight">${safeName}</span>, your account has been created successfully.`,
        intro:
          "Please verify your email address and set your password by clicking the button below.",
        ctaLabel: "Verify Email & Set Password",
        ctaUrl: verificationLink,
        footer: "This is an automated message, please do not reply.",
        panels: [
          `<div class="callout" style="background-color:#f5f5f5; border:0; border-radius:10px; padding:14px 16px; font-size:14px; line-height:1.6; color:#111111;" bgcolor="#f5f5f5">This verification link will expire in <span class="highlight">24 hours</span>. If it expires, you will need to request a new one.</div>`,
          `<p class="body-copy muted" style="margin:0; font-size:12px; line-height:1.6; color:#6b7280;">If the button does not work, use this link: <span class="link" style="color:#ea7425 !important; word-break:break-all;">${safeLink}</span></p>`,
        ],
      }),
      text: `Welcome ${name}. Verify your email and set your password here: ${verificationLink}`,
    };
  },

  // Resend verification email template
  resendVerification: (name: string, verificationLink: string) => {
    const safeName = escapeHtml(name || "there");
    return {
      subject: "Verify Your Email - CRM Platform",
      html: createActionEmail({
        title: "Email Verification",
        subtitle: `Hello <span class="highlight">${safeName}</span>, here is your new verification link.`,
        intro:
          'Please verify your email address and set your password. This link will expire in <span class="highlight">24 hours</span>.',
        ctaLabel: "Verify Email & Set Password",
        ctaUrl: verificationLink,
        footer: "This is an automated message, please do not reply.",
        postscript: "If you did not request this, you can ignore this email.",
      }),
      text: `Hello ${name}, verify your email here: ${verificationLink}`,
    };
  },

  // Verification success email
  verificationSuccess: (name: string) => {
    const loginUrl = `${process.env.FRONTEND_URL || ""}/login`;
    return {
      subject: "Email Verified Successfully - CRM Platform",
      html: createActionEmail({
        title: "Email Verified Successfully!",
        subtitle: `Hello <span class="highlight">${escapeHtml(name || "there")}</span>, your email has been verified.`,
        intro: "You can now log in to your account and access all features.",
        ctaLabel: "Go to Login",
        ctaUrl: loginUrl,
        footer: "This is an automated message, please do not reply.",
      }),
      text: `Hello ${name}, your email has been verified. Log in here: ${loginUrl}`,
    };
  },

  emailVerified: () => ({
    subject: "Email Verified Successfully",
    html: createActionEmail({
      title: "Email Verified",
      subtitle: "Your email has been verified successfully.",
      intro: "You can now access all features of your account.",
      footer: "This is an automated message, please do not reply.",
    }),
    text: "Your email has been verified successfully.",
  }),

dailyUserDigest: ({
  recipientName,
  summaryDateLabel,
  timeZone,
  stats,
  nearStageProjects,
  dueTodayTasks,
  overdueTasks,
  dueTodayFollowUps,
  assignedLeads,
  isAfterSalesSupport,
  dispatchSummary,
  dispatchItems,
  testingSummary,
  testingDevices,
}: {
  recipientName: string;
  summaryDateLabel: string;
  dashboardUrl?: string;
  timeZone: string;
  stats: {
    totalAssignedProjects: number;
    totalAssignedTasks: number;
    pendingTasks: number;
    totalAssignedLeads: number;
    newLeads: number;
    followUpLeads: number;
    opportunityLeads: number;
  };
  nearStageProjects: Array<Record<string, any>>;
  dueTodayTasks: Array<Record<string, any>>;
  overdueTasks: Array<Record<string, any>>;
  dueTodayFollowUps: Array<Record<string, any>>;
  assignedLeads: Array<Record<string, any>>;
  isAfterSalesSupport?: boolean;
  dispatchSummary?: Record<string, any>;
  dispatchItems?: Array<Record<string, any>>;
  testingSummary?: Record<string, any>;
  testingDevices?: Array<Record<string, any>>;
}) => {
  const safeName = escapeHtml(recipientName || "Team Member");
  const safeDateLabel = escapeHtml(summaryDateLabel);
  const safeTimeZone = escapeHtml(timeZone);
  const safeDashboardUrl = escapeHtml(CRM_DASHBOARD_URL);
  const safeBrandLogoUrl = escapeHtml(getEmailBrandLogoUrl());

  const subject = `Your Daily CRM Summary for ${summaryDateLabel}`;

  // Helper to render a list of items with a custom template
  const renderListItems = (
    items: Array<Record<string, any>>,
    itemTemplate: (item: Record<string, any>) => string
  ): string => {
    if (!items.length) return '';
    return `<ul class="list" style="list-style:none; margin:0; padding:0;">
      ${items.map(item => `<li style="background-color:#f5f5f5; border:0; border-radius:10px; padding:12px 14px; margin-bottom:8px; font-size:14px; color:#111111;">${itemTemplate(item)}</li>`).join('')}
    </ul>`;
  };

  // Helper to conditionally add a section
  const addSection = (title: string, content: string): string => {
    if (!content) return '';
    return `
      <h2 class="section-title" style="color:#111111; font-size:18px; margin:16px 0 16px 0;">${escapeHtml(title)}</h2>
      ${content}
  `;
};

// Build only non-zero stat cards
const statCards = [
  { value: stats.totalAssignedProjects,    label: "Assigned Projects" },
  { value: stats.totalAssignedTasks,       label: "Assigned Tasks" },
  { value: nearStageProjects.length,       label: "Projects Near Deadline" },
  { value: stats.pendingTasks,             label: "Pending Tasks" },
  { value: stats.totalAssignedLeads,       label: "Assigned Leads" },
  { value: stats.newLeads,                 label: "New Leads" },
  { value: stats.followUpLeads,            label: "Follow-up Leads" },
  { value: stats.opportunityLeads,         label: "Opportunities" },
  { value: dueTodayFollowUps.length,       label: "Follow-ups Today" },
  ...(isAfterSalesSupport ? [
    { value: Number(dispatchSummary?.pending_dispatch_count ?? 0), label: "Pending Dispatches" },
    { value: Number(dispatchSummary?.overdue_dispatch_count ?? 0), label: "Overdue Dispatches" },
    { value: Number(testingSummary?.testing_in_progress_count ?? 0), label: "Testing In Progress" },
    { value: Number(testingSummary?.updated_today_count ?? 0), label: "Testing Updated Today" },
  ] : []),
].filter(card => card.value > 0);

const renderStatRows = (cards: { value: number; label: string }[]): string => {
  if (!cards.length) return '';
  const rows: string[] = [];
  for (let i = 0; i < cards.length; i += 3) {
    const rowCards = cards.slice(i, i + 3);
    // Pad to 3 with empty invisible cells so layout stays even
    while (rowCards.length < 3) rowCards.push({ value: -1, label: '' });
    rows.push(`
      <tr>
        ${rowCards.map(card => card.value === -1
          ? `<td style="border:0; padding:0;"></td>`
          : `<td style="background-color:#f5f5f5; border:0; border-radius:12px; padding:16px 8px; text-align:center;" bgcolor="#f5f5f5">
              <span class="stat-value" style="font-size:34px; font-weight:700; color:#111111; display:block;">${card.value}</span>
              <span class="stat-label" style="font-size:13px; color:#4b5563; display:block;">${escapeHtml(card.label)}</span>
            </td>`
        ).join('')}
      </tr>
    `);
  }
  return rows.join('');
};

  // Build dynamic sections based on data presence
  let dynamicContent = '';

  // Projects Near Deadline section (only if there are projects)
  if (nearStageProjects.length > 0) {
    const projectsHtml = `
      <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
        ${renderListItems(
          nearStageProjects,
          (item) => `
            <strong>${escapeHtml(item.name)}</strong>
            ${item.stage_name ? ` · ${escapeHtml(item.stage_name)}` : ""}
            <span class="chip" style="background-color:#ea7425 !important; color:#fff;">${escapeHtml(item.days_remaining)}d left</span>
          `
        )}
      </div>
    `;
    dynamicContent += addSection("Projects Near Deadline", projectsHtml);
  }

  if (assignedLeads.length > 0) {
    const leadsHtml = `
      <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
        <div style="display:block;">
          ${assignedLeads.map((item) => {
            const emails = Array.isArray(item.email) ? item.email.filter(Boolean).join(", ") : "";
            const phones = Array.isArray(item.phone_no) ? item.phone_no.filter(Boolean).join(", ") : "";
            const location = [item.city, item.state].filter(Boolean).join(", ");
            const title = item.contact_name || item.company_name || "Lead";
            const status = item.status ? String(item.status).replaceAll("_", " ") : "";

            return `
              <table class="followup-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:separate; border-spacing:0; background-color:#ffffff !important; border:0; border-radius:16px; overflow:hidden; margin-bottom:10px;" bgcolor="#ffffff">
                <tr>
                  <td class="followup-card-left" style="width:58%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:16px 0 0 16px;" bgcolor="#ffffff" valign="top">
                    <div class="followup-title" style="font-size:20px; line-height:1.25; font-weight:700; color:#111111 !important;">${escapeHtml(title)}</div>
                    ${item.company_name ? `<div class="followup-meta-row" style="margin-top:10px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">Company:</strong> ${escapeHtml(item.company_name)}</div>` : ""}
                    ${item.designation ? `<div class="followup-meta-row" style="margin-top:6px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">Role:</strong> ${escapeHtml(item.designation)}</div>` : ""}
                    ${status ? `<div style="margin-top:10px;"><span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0;">${escapeHtml(status)}</span></div>` : ""}
                  </td>
                  <td class="followup-card-right" style="width:42%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:0 16px 16px 0;" bgcolor="#ffffff" valign="top">
                    ${phones ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:62px; color:#111111 !important;">Phone:</strong> ${escapeHtml(phones)}</div>` : ""}
                    ${emails ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:62px; color:#111111 !important;">Email:</strong> ${escapeHtml(emails)}</div>` : ""}
                    ${location ? `<div class="followup-meta-row" style="margin-bottom:0; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:62px; color:#111111 !important;">City:</strong> ${escapeHtml(location)}</div>` : ""}
                  </td>
                </tr>
              </table>
            `;
          }).join("")}
        </div>
      </div>
    `;
    dynamicContent += addSection("Leads", leadsHtml);
  }

  // Overdue section (only if there are overdue tasks)
  const hasOverdue = overdueTasks.length > 0;
  if (hasOverdue) {
    let overdueHtml = '';
    if (overdueTasks.length > 0) {
      overdueHtml += `
        <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
          <h3 style="color:#111111; font-size:16px; margin:0 0 12px;">Tasks</h3>
          ${renderListItems(
            overdueTasks,
            (item) => `
              <strong>${escapeHtml(item.title)}</strong> for ${escapeHtml(item.project_name || "No Project")}
              <br><span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0; margin-top:8px;">${escapeHtml(item.days_overdue)}d overdue</span>
            `
          )}
        </div>
      `;
    }
    dynamicContent += addSection("Overdue TO‑DOs", overdueHtml);
  }

  // Upcoming section (only if there are due today tasks)
  const hasUpcoming = dueTodayTasks.length > 0;
  if (hasUpcoming) {
    let upcomingHtml = '';
    if (dueTodayTasks.length > 0) {
      upcomingHtml += `
        <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
          <h3 style="color:#111111; font-size:16px; margin:0 0 12px;">Tasks due today</h3>
          ${renderListItems(
            dueTodayTasks,
            (item) => `
              <strong>${escapeHtml(item.title)}</strong> for ${escapeHtml(item.project_name || "No Project")}
              <span class="chip" style="background-color:#ea7425 !important; color:#fff;">${escapeHtml(item.priority || "due today")}</span>
            `
          )}
        </div>
      `;
    }
    dynamicContent += addSection("Upcoming TO‑DOs", upcomingHtml);
  }

  if (dueTodayFollowUps.length > 0) {
    const followUpsHtml = `
      <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
        <h3 style="color:#111111; font-size:16px; margin:0 0 12px;">Follow-ups due today</h3>
        ${renderListItems(
          dueTodayFollowUps,
          (item) => {
            const projectNames = Array.isArray(item.project_names)
              ? item.project_names.filter(Boolean).join(", ")
              : "";
            const contactEmails = Array.isArray(item.contact_emails)
              ? item.contact_emails.filter(Boolean).join(", ")
              : "";
            const contactPhones = Array.isArray(item.contact_phone_numbers)
              ? item.contact_phone_numbers.filter(Boolean).join(", ")
              : "";
            const title = item.contact_name || item.title || "Follow-up";

            return `
              <table class="followup-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:separate; border-spacing:0; background-color:#ffffff !important; border:0; border-radius:16px; overflow:hidden;" bgcolor="#ffffff">
                <tr>
                  <td class="followup-card-left" style="width:56%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:16px 0 0 16px;" bgcolor="#ffffff" valign="top">
                    <div class="followup-title" style="font-size:24px; line-height:1.2; font-weight:700; color:#111111 !important;">${escapeHtml(title)}</div>
                    ${projectNames ? `<div class="followup-meta-row" style="margin-top:14px; margin-bottom:0; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Project:</strong> ${escapeHtml(projectNames)}</div>` : ""}
                    ${item.contact_designation ? `<div class="followup-meta-row" style="margin-top:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Role:</strong> ${escapeHtml(item.contact_designation)}</div>` : ""}
                    ${item.follow_up_type ? `<div style="margin-top:8px;"><span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0;">${escapeHtml(item.follow_up_type)}</span></div>` : ""}
                    ${item.description ? `<div class="followup-description" style="margin-top:8px; font-size:12px; line-height:1.5; color:#6b7280 !important;">${escapeHtml(item.description)}</div>` : ""}
                  </td>
                  <td class="followup-card-right" style="width:44%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:0 16px 16px 0;" bgcolor="#ffffff" valign="top">
                    ${contactPhones ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Phone:</strong> ${escapeHtml(contactPhones)}</div>` : ""}
                    ${contactEmails ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Email:</strong> ${escapeHtml(contactEmails)}</div>` : ""}
                    ${item.company_name ? `<div class="followup-meta-row" style="margin-bottom:0; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Company:</strong> ${escapeHtml(item.company_name)}</div>` : ""}
                  </td>
                </tr>
              </table>
            `;
          },
        )}
      </div>
    `;

    dynamicContent += addSection("Today's Follow-ups", followUpsHtml);
  }

  if (isAfterSalesSupport && Array.isArray(dispatchItems) && dispatchItems.length > 0) {
    const dispatchHtml = `
      <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
        <h3 style="color:#111111; font-size:16px; margin:0 0 12px;">Dispatch attention</h3>
        <div style="display:block;">
          ${dispatchItems.map((item) => `
            <table class="followup-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:separate; border-spacing:0; background-color:#ffffff !important; border:0; border-radius:16px; overflow:hidden; margin-bottom:10px;" bgcolor="#ffffff">
              <tr>
                <td class="followup-card-left" style="width:58%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:16px 0 0 16px;" bgcolor="#ffffff" valign="top">
                  <div class="followup-title" style="font-size:20px; line-height:1.25; font-weight:700; color:#111111 !important;">${escapeHtml(item.po_number || "Dispatch")}</div>
                  ${item.project_name ? `<div class="followup-meta-row" style="margin-top:10px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Project:</strong> ${escapeHtml(item.project_name)}</div>` : ""}
                  ${item.company_name ? `<div class="followup-meta-row" style="margin-top:6px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Company:</strong> ${escapeHtml(item.company_name)}</div>` : ""}
                </td>
                <td class="followup-card-right" style="width:42%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:0 16px 16px 0;" bgcolor="#ffffff" valign="top">
                  ${item.expected_dispatch_date ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:74px; color:#111111 !important;">Expected:</strong> ${escapeHtml(item.expected_dispatch_date)}</div>` : ""}
                  ${item.actual_dispatch_date ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:74px; color:#111111 !important;">Actual:</strong> ${escapeHtml(item.actual_dispatch_date)}</div>` : ""}
                  ${item.days_overdue ? `<span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0;">${escapeHtml(item.days_overdue)}d overdue</span>` : item.status ? `<span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0;">${escapeHtml(item.status)}</span>` : ""}
                </td>
              </tr>
            </table>
          `).join("")}
        </div>
      </div>
    `;
    dynamicContent += addSection("Dispatch", dispatchHtml);
  }

  if (isAfterSalesSupport && Array.isArray(testingDevices) && testingDevices.length > 0) {
    const testingHtml = `
      <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px; margin-bottom:24px;" bgcolor="#f8f8f8">
        <h3 style="color:#111111; font-size:16px; margin:0 0 12px;">Testing devices</h3>
        <div style="display:block;">
          ${testingDevices.map((item) => {
            const identifier = item.serial_number || item.imei_number || item.mac_no || item.device || "Testing Device";
            const status = item.status ? String(item.status).replaceAll("_", " ") : "";

            return `
              <table class="followup-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:separate; border-spacing:0; background-color:#ffffff !important; border:0; border-radius:16px; overflow:hidden; margin-bottom:10px;" bgcolor="#ffffff">
                <tr>
                  <td class="followup-card-left" style="width:58%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:16px 0 0 16px;" bgcolor="#ffffff" valign="top">
                    <div class="followup-title" style="font-size:20px; line-height:1.25; font-weight:700; color:#111111 !important;">${escapeHtml(identifier)}</div>
                    ${item.project_name ? `<div class="followup-meta-row" style="margin-top:10px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">Project:</strong> ${escapeHtml(item.project_name)}</div>` : ""}
                    ${item.epc ? `<div class="followup-meta-row" style="margin-top:6px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:64px; color:#111111 !important;">EPC:</strong> ${escapeHtml(item.epc)}</div>` : ""}
                    ${status ? `<div style="margin-top:10px;"><span class="chip" style="background-color:#ea7425 !important; color:#fff; margin-left:0;">${escapeHtml(status)}</span></div>` : ""}
                  </td>
                  <td class="followup-card-right" style="width:42%; padding:16px 18px 14px; vertical-align:top; background-color:#ffffff !important; border:0; border-radius:0 16px 16px 0;" bgcolor="#ffffff" valign="top">
                    ${item.type ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">Type:</strong> ${escapeHtml(item.type)}</div>` : ""}
                    ${item.device ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">Device:</strong> ${escapeHtml(item.device)}</div>` : ""}
                    ${item.rs_no ? `<div class="followup-meta-row" style="margin-bottom:8px; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">RS No:</strong> ${escapeHtml(item.rs_no)}</div>` : ""}
                    ${item.tested_by_name ? `<div class="followup-meta-row" style="margin-bottom:0; font-size:13px; line-height:1.5; color:#4b5563 !important;"><strong class="followup-label" style="display:inline-block; min-width:70px; color:#111111 !important;">Tester:</strong> ${escapeHtml(item.tested_by_name)}</div>` : ""}
                  </td>
                </tr>
              </table>
            `;
          }).join("")}
        </div>
      </div>
    `;
    dynamicContent += addSection("Testing", testingHtml);
  }

  const html = `
<!DOCTYPE html>
<html bgcolor="#ffffff" style="background-color:#ffffff;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }
  /* RESET & GLOBAL */
  body, table, td, p, a, div, span {
    margin: 0;
    padding: 0;
    border: 0;
    font-family: Arial, Helvetica, sans-serif;
  }
  body {
    background-color: #ffffff !important;
    color: #111111 !important;
    -webkit-text-size-adjust: 100%;
    -ms-text-size-adjust: 100%;
  }
  .ExternalClass, .ReadMsgBody {
    width: 100%;
    background-color: #ffffff;
  }
  /* MAIN CONTAINER */
  .wrapper {
    width: 100%;
    background-color: #ffffff !important;
    padding: 20px 0;
  }
  .container {
    max-width: 720px;
    margin: 0 auto;
    background-color: #ffffff !important;
    border: 0;
    border-radius: 16px;
    overflow: hidden;
  }
  /* HERO – no stacking, prevent dark mode override */
  .hero {
    background-color: #ea7425 !important;
  }
  .hero-table {
    width: 100%;
    background-color: #ea7425 !important;
  }
  .hero-table td {
    vertical-align: top;
    background-color: #ea7425 !important;
  }
  .hero-copy {
    padding: 24px 20px 20px 28px;
  }
  .hero-copy h1 {
    font-size: 24px;
    line-height: 1.2;
    color: #ffffff !important;
    margin: 0 0 6px;
  }
  .hero-copy p {
    font-size: 14px;
    line-height: 1.5;
    color: #fff4ea !important;
    margin: 0;
  }
  .hero-brand {
    padding: 20px 28px 20px 20px;
    text-align: right;
  }
  .brand-logo {
    width: 110px;
    height: auto;
    border: 0;
  }
  /* Theme + orange lock */
  @media (prefers-color-scheme: dark) {
    body {
      background-color: #000000 !important;
      color: #ffffff !important;
    }
    .ExternalClass, .ReadMsgBody, .wrapper {
      background-color: #000000 !important;
    }
    .container, .content, .footer {
      background-color: #111111 !important;
    }
    .section-title, .stat-value, .list strong, .panel h3 {
      color: #ffffff !important;
    }
    .content {
      border-color: #9b3300 !important;
    }
    .panel, .empty-state {
      background-color: #1e1e1e !important;
    }
    .stats-table td {
      background-color: #252525 !important;
    }
    .stat-label, .list li, .footer {
      color: #e5e5e5 !important;
    }
    .hero, .hero-table, .hero-table td, .hero-copy, .hero-brand {
      background-color: #ea7425 !important;
    }
    .brand-logo {
      filter: brightness(1) !important;
    }
  }
  /* CONTENT */
  .content {
    padding: 28px 28px 34px;
    background-color: #ffffff !important;
    border-left: 1px solid #ea7425;
    border-right: 1px solid #ea7425;
    border-bottom: 1px solid #ea7425;
    border-radius: 0 0 16px 16px;
  }
  /* SECTIONS */
  .section-title {
    font-size: 18px;
    font-weight: 700;
    color: #111111 !important;
    margin: 0 0 16px 0;
  }
  .panel {
    background-color: #f8f8f8 !important;
    border: 0;
    border-radius: 12px;
    padding: 18px;
    margin-bottom: 24px;
  }
  .panel h3 {
    font-size: 16px;
    font-weight: 700;
    color: #111111 !important;
    margin: 0 0 12px 0;
  }
  .panel-subtitle {
    font-size: 13px;
    color: #6b7280 !important;
    margin: 0 0 14px 0;
  }
  /* STATS CARD (6 cards, 2x3) */
  .stats-table {
    width: 100%;
    border-collapse: collapse;
  }
  .stats-table td {
    width: 33.33%;
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 12px;
    padding: 16px 8px;
    text-align: center;
  }
  .stat-value {
    display: block;
    font-size: 34px;
    font-weight: 700;
    color: #111111 !important;
    line-height: 1.1;
    margin-bottom: 8px;
  }
  .stat-label {
    display: block;
    font-size: 13px;
    color: #4b5563 !important;
    line-height: 1.4;
  }
  /* LISTS */
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .list li {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 8px;
    font-size: 14px;
    color: #111111 !important;
  }
  .list li:last-child {
    margin-bottom: 0;
  }
  .list strong {
    color: #111111 !important;
  }
  .chip {
    display: inline-block;
    background-color: #ea7425 !important;
    color: #ffffff !important;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
    margin-left: 8px;
  }
  .empty-state {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    color: #6b7280 !important;
    font-size: 14px;
    text-align: center;
  }
  /* CTA BUTTON */
  .cta {
    text-align: center;
    margin-top: 12px;
  }
  .cta a {
    display: inline-block;
    background-color: #ea7425 !important;
    color: #ffffff !important;
    text-decoration: none;
    font-weight: 700;
    font-size: 15px;
    padding: 12px 28px;
    border-radius: 40px;
  }
  /* FOOTER */
  .footer {
    background-color: #ffffff !important;
    padding: 0 28px 24px;
    text-align: center;
    font-size: 12px;
    color: #6b7280 !important;
  }
  /* MOBILE – preserve hero two columns, logo bigger */
  @media only screen and (max-width: 600px) {
    .hero-copy, .hero-brand {
      display: table-cell !important;
      width: auto !important;
    }
    .hero-copy {
      padding: 20px 12px 20px 20px;
    }
    .hero-brand {
      padding: 20px 20px 20px 12px;
    }
    .brand-logo {
      width: 130px !important;  /* larger on mobile */
    }
    .content {
      padding: 20px;
    }
    .stats-table td {
      padding: 12px 4px;
    }
    .stat-value {
      font-size: 26px;
    }
    .stat-label {
      font-size: 11px;
    }
    .followup-card {
      table-layout: fixed !important;
    }
    .followup-card tr,
    .followup-card td {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }
    .followup-card-left,
    .followup-card-right {
      width: 100% !important;
      padding: 16px 18px 12px !important;
    }
    .followup-card-right {
      padding-top: 0 !important;
    }
    .followup-meta-row {
      word-break: break-all !important;
      overflow-wrap: break-word !important;
    }
    .followup-title {
      font-size: 20px !important;
    }
    .followup-card-left {
      padding-bottom: 8px !important;
      border-radius: 16px 16px 0 0 !important;
    }
    .followup-card-right {
      padding-top: 0 !important;
      border-radius: 0 0 16px 16px !important;
    }
    .followup-meta-row strong {
      min-width: 58px !important;
    }
    .chip {
      display: block !important;
      width: fit-content !important;
      margin-left: 0 !important;
      margin-top: 8px !important;
    }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#ffffff;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; min-height:100%;" bgcolor="#ffffff">
<tr><td style="background-color:#ffffff; padding:20px 0;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
  <tr>
    <td align="center" bgcolor="#ffffff" style="background-color:#ffffff; padding:20px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:720px; background-color:#ffffff; border-radius:16px; overflow:hidden;" bgcolor="#ffffff">
        <tr>
          <td style="background-color:#ea7425; padding:0;" bgcolor="#ea7425">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ea7425" style="background-color:#ea7425;">
              <tr>
                <td style="background-color:#ea7425; vertical-align:top; padding:24px 20px 20px 28px;" bgcolor="#ea7425" valign="top">
                  <h1 style="color:#ffffff !important; margin:0 0 6px; font-size:24px; font-family:Arial,Helvetica,sans-serif;">Hello ${safeName}</h1>
                  <p style="color:#fff4ea !important; margin:0; font-size:14px; font-family:Arial,Helvetica,sans-serif;">Your Work Summary for <strong style="color:#ffffff;">${safeDateLabel}</strong></p>
                </td>
                <td style="background-color:#ea7425; vertical-align:top; text-align:right; padding:20px 28px 20px 20px;" bgcolor="#ea7425" valign="top" align="right">
                  <img src="${safeBrandLogoUrl}" alt="Intellisolar" width="110" style="width:110px; height:auto; border:0; display:block;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
        <td class="content" style="background-color:#ffffff; padding:28px 28px 34px;" bgcolor="#ffffff">

    <!-- ========== OVERVIEW – DYNAMIC STAT CARDS ========== -->
${statCards.length > 0 ? `
  <h2 class="section-title" style="color:#111111; font-size:18px; margin:0 0 16px;">Overview</h2>
  <table class="stats-table" width="100%" cellpadding="0" cellspacing="8" border="0" style="border-collapse:separate; border-spacing:8px;">
    ${renderStatRows(statCards)}
  </table>
` : ''}

      <!-- ========== DYNAMIC SECTIONS (only shown when data exists) ========== -->
      ${dynamicContent}

      <!-- CTA BUTTON -->
      <div class="cta" style="text-align:center; margin-top:12px;">
        <a href="${safeDashboardUrl}" style="display:inline-block; background-color:#ea7425 !important; color:#ffffff !important; text-decoration:none; font-weight:700; font-size:15px; padding:12px 28px; border-radius:40px;">Open CRM Dashboard</a>
      </div>

          </td>
        </tr>
        <tr>
          <td style="background-color:#ffffff; padding:24px 28px 24px; text-align:center; font-size:12px; color:#6b7280; font-family:Arial,Helvetica,sans-serif;" bgcolor="#ffffff" align="center">
            This is an automated daily summary from CRM Platform.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</td></tr>
</table>
</body>
</html>
  `;

  // const text = [
  //   `Hello ${recipientName},`,
  //   ``,
  //   `Here is your CRM summary for ${summaryDateLabel}.`,
  //   `Assigned projects: ${stats.totalAssignedProjects}`,
  //   `Assigned tasks: ${stats.totalAssignedTasks}`,
  //   `Pending tasks: ${stats.pendingTasks}`,
  //   `Assigned leads: ${stats.totalAssignedLeads}`,
  //   `Projects near stage deadline: ${nearStageProjects.length}`,
  //   `Tasks due today: ${dueTodayTasks.length}`,
  //   `Overdue tasks: ${overdueTasks.length}`,
  //   `Follow-ups due today: ${dueTodayFollowUps.length}`,
  //   ``,
  //   `Dashboard: ${CRM_DASHBOARD_URL}`,
  // ].join('\n');

  const text = [
    `Hello ${recipientName},`,
    ``,
    `Here is your CRM summary for ${summaryDateLabel}.`,
    ...(stats.totalAssignedProjects   > 0 ? [`Assigned projects: ${stats.totalAssignedProjects}`]     : []),
    ...(stats.totalAssignedTasks      > 0 ? [`Assigned tasks: ${stats.totalAssignedTasks}`]           : []),
    ...(stats.pendingTasks            > 0 ? [`Pending tasks: ${stats.pendingTasks}`]                  : []),
    ...(stats.totalAssignedLeads      > 0 ? [`Assigned leads: ${stats.totalAssignedLeads}`]           : []),
    ...(stats.newLeads                > 0 ? [`New leads: ${stats.newLeads}`]                         : []),
    ...(stats.followUpLeads           > 0 ? [`Follow-up leads: ${stats.followUpLeads}`]               : []),
    ...(stats.opportunityLeads        > 0 ? [`Opportunities: ${stats.opportunityLeads}`]              : []),
    ...(nearStageProjects.length      > 0 ? [`Projects near deadline: ${nearStageProjects.length}`]   : []),
    ...(dueTodayTasks.length          > 0 ? [`Tasks due today: ${dueTodayTasks.length}`]              : []),
    ...(overdueTasks.length           > 0 ? [`Overdue tasks: ${overdueTasks.length}`]                 : []),
    ...(dueTodayFollowUps.length      > 0 ? [`Follow-ups due today: ${dueTodayFollowUps.length}`]     : []),
    ...(isAfterSalesSupport && Number(dispatchSummary?.pending_dispatch_count ?? 0) > 0 ? [`Pending dispatches: ${dispatchSummary?.pending_dispatch_count}`] : []),
    ...(isAfterSalesSupport && Number(testingSummary?.testing_in_progress_count ?? 0) > 0 ? [`Testing in progress: ${testingSummary?.testing_in_progress_count}`] : []),
    ``,
    `Dashboard: ${CRM_DASHBOARD_URL}`,
  ].join('\n');

  return { subject, html, text };
},

  weeklySalesTargetSummaryEmployee: ({
    recipientName,
    summaryDateLabel,
    timeZone,
    rows,
  }: {
    recipientName: string;
    summaryDateLabel: string;
    timeZone: string;
    rows: Array<Record<string, any>>;
  }) => {
    const safeName = escapeHtml(recipientName || "Team Member");
    const safeDateLabel = escapeHtml(summaryDateLabel);
    const safeTimeZone = escapeHtml(timeZone);
    const safeDashboardUrl = escapeHtml(CRM_DASHBOARD_URL);
    const safeBrandLogoUrl = escapeHtml(getEmailBrandLogoUrl());

    const subject = `Weekly Sales Target Summary - ${summaryDateLabel}`;

    const html = `
<!DOCTYPE html>
<html bgcolor="#ffffff" style="background-color:#ffffff;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }
  body, table, td, p, a, div, span {
    margin: 0;
    padding: 0;
    border: 0;
    font-family: Arial, Helvetica, sans-serif;
  }
  body {
    background-color: #ffffff !important;
    color: #111111;
    -webkit-text-size-adjust: 100%;
    -ms-text-size-adjust: 100%;
  }
  .ExternalClass, .ReadMsgBody {
    width: 100%;
    background-color: #ffffff;
  }
  .wrapper {
    width: 100%;
    background-color: #ffffff !important;
    padding: 20px 0;
  }
  .container {
    max-width: 720px;
    margin: 0 auto;
    background-color: #ffffff !important;
    border: 0;
    border-radius: 16px;
    overflow: hidden;
  }
  .hero {
    background-color: #ea7425 !important;
  }
  .hero-table {
    width: 100%;
    background-color: #ea7425 !important;
  }
  .hero-table td {
    vertical-align: top;
    background-color: #ea7425 !important;
  }
  .hero-copy {
    padding: 24px 20px 20px 28px;
  }
  .hero-copy h1 {
    font-size: 24px;
    line-height: 1.2;
    color: #ffffff !important;
    margin: 0 0 6px;
  }
  .hero-copy p {
    font-size: 14px;
    line-height: 1.5;
    color: #fff4ea !important;
    margin: 0;
  }
  .hero-brand {
    padding: 20px 28px 20px 20px;
    text-align: right;
  }
  .brand-logo {
    width: 110px;
    height: auto;
    border: 0;
  }
  @media (prefers-color-scheme: dark) {
    body {
      background-color: #000000 !important;
      color: #ffffff !important;
    }
    .ExternalClass, .ReadMsgBody, .wrapper {
      background-color: #000000 !important;
    }
    .container, .content, .footer {
      background-color: #111111 !important;
    }
    .content {
      border-color: #9b3300 !important;
    }
    .panel, .stat, .list li, .empty-state {
      background-color: #1e1e1e !important;
    }
    .card-title, .list strong {
      color: #ffffff !important;
    }
    .meta, .stat-label, .list li, .footer {
      color: #d4d4d4 !important;
    }
    .hero, .hero-table, .hero-table td, .hero-copy, .hero-brand {
      background-color: #ea7425 !important;
    }
    .brand-logo {
      filter: brightness(1) !important;
    }
  }
  .content {
    padding: 28px 28px 34px;
    background-color: #ffffff !important;
    border-left: 1px solid #ea7425;
    border-right: 1px solid #ea7425;
    border-bottom: 1px solid #ea7425;
    border-radius: 0 0 16px 16px;
  }
  .panel {
    background-color: #f8f8f8 !important;
    border: 0;
    border-radius: 12px;
    padding: 18px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .list li {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 12px;
    font-size: 14px;
    color: #111111 !important;
  }
  .list li:last-child {
    margin-bottom: 0;
  }
  .empty-state {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    color: #6b7280 !important;
    font-size: 14px;
    text-align: center;
  }
  .card-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 700;
    color: #111111 !important;
  }
  .meta {
    font-size: 13px;
    color: #6b7280 !important;
    margin-bottom: 10px;
  }
  .stats {
    font-size: 0;
    margin: 0 -6px;
  }
  .stat {
    display: inline-block;
    vertical-align: top;
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 10px 12px;
    min-width: 120px;
    width: calc(50% - 12px);
    margin: 0 6px 12px;
    box-sizing: border-box;
  }
  .stat-value {
    display: block;
    font-size: 16px;
    line-height: 1.3;
    font-weight: 700;
    color: inherit;
  }
  .stat-label {
    display: block;
    font-size: 12px;
    color: #6b7280 !important;
    margin-top: 4px;
    line-height: 1.4;
  }
  .cta {
    text-align: center;
    margin-top: 22px;
  }
  .cta a {
    display: inline-block;
    background-color: #ea7425 !important;
    color: #ffffff !important;
    text-decoration: none;
    font-weight: 700;
    font-size: 15px;
    padding: 12px 28px;
    border-radius: 40px;
  }
  .footer {
    background-color: #ffffff !important;
    padding: 0 28px 24px;
    text-align: center;
    font-size: 12px;
    color: #6b7280 !important;
  }
  @media only screen and (max-width: 600px) {
    .hero-copy, .hero-brand {
      display: table-cell !important;
      width: auto !important;
    }
    .hero-copy {
      padding: 20px 12px 20px 20px;
    }
    .hero-brand {
      padding: 20px 20px 20px 12px;
    }
    .brand-logo {
      width: 130px !important;
    }
    .content {
      padding: 20px;
    }
    .stat {
      width: 100% !important;
      min-width: 0 !important;
      margin: 0 0 8px !important;
    }
    .cta a {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
      text-align: center !important;
    }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#ffffff;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; min-height:100%;" bgcolor="#ffffff">
<tr><td style="background-color:#ffffff; padding:20px 0;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
  <tr>
    <td align="center" bgcolor="#ffffff" style="background-color:#ffffff; padding:20px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:720px; background-color:#ffffff; border-radius:16px; overflow:hidden;" bgcolor="#ffffff">
        <tr>
          <td style="background-color:#ea7425; padding:0;" bgcolor="#ea7425">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ea7425" style="background-color:#ea7425;">
              <tr>
                <td style="background-color:#ea7425; vertical-align:top; padding:24px 20px 20px 28px;" bgcolor="#ea7425" valign="top">
                  <h1 style="color:#ffffff !important; margin:0 0 6px; font-size:24px; font-family:Arial,Helvetica,sans-serif;">Hello ${safeName}</h1>
                  <p style="color:#fff4ea !important; margin:0; font-size:14px; font-family:Arial,Helvetica,sans-serif;">Here is your weekly sales target summary for <strong style="color:#ffffff;">${safeDateLabel}</strong>.</p>
                </td>
                <td style="background-color:#ea7425; vertical-align:top; text-align:right; padding:20px 28px 20px 20px;" bgcolor="#ea7425" valign="top" align="right">
                  <img src="${safeBrandLogoUrl}" alt="Intellisolar" width="110" style="width:110px; height:auto; border:0; display:block;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
        <td class="content" style="background-color:#ffffff; padding:28px 28px 34px;" bgcolor="#ffffff">
            <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px;" bgcolor="#f8f8f8">
              ${renderList(
                rows,
                "No active weekly, monthly, or quarterly sales targets for this period.",
                (row) => `
                  <div>
                    <h3 class="card-title">${escapeHtml(row.report_name || "Weekly Sales Target")}</h3>
                    <div class="meta">${getSalesTargetPeriodLabel(row)}</div>
                    <div class="stats">
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#2563eb !important;">₹${escapeHtml(row.target_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Target</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#16a34a !important;">₹${escapeHtml(row.achieved_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Achieved</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#dc2626 !important;">₹${escapeHtml(row.remaining_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Remaining</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#ca8a04 !important;">${escapeHtml(row.achievement_percent)}%</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Progress</div></div>
                    </div>
                  </div>
                `,
              )}
            </div>
            <div class="cta" style="text-align:center; margin-top:22px;">
              <a href="${safeDashboardUrl}" style="display:inline-block; background-color:#ea7425 !important; color:#ffffff !important; text-decoration:none; font-weight:700; font-size:15px; padding:12px 28px; border-radius:40px;">Open CRM Dashboard</a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background-color:#ffffff; padding:0 28px 24px; text-align:center; font-size:12px; color:#6b7280; font-family:Arial,Helvetica,sans-serif;" bgcolor="#ffffff" align="center">This is an automated weekly summary.</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
    `;

    return { subject, html, text: `Weekly Sales Target Summary - ${summaryDateLabel}\nDashboard: ${CRM_DASHBOARD_URL}` };
  },

  weeklySalesTargetSummaryManager: ({
    recipientName,
    summaryDateLabel,
    timeZone,
    rows,
  }: {
    recipientName: string;
    summaryDateLabel: string;
    timeZone: string;
    rows: Array<Record<string, any>>;
  }) => {
    const safeName = escapeHtml(recipientName || "Sales Manager");
    const safeDateLabel = escapeHtml(summaryDateLabel);
    const safeTimeZone = escapeHtml(timeZone);
    const safeDashboardUrl = escapeHtml(CRM_DASHBOARD_URL);
    const safeBrandLogoUrl = escapeHtml(getEmailBrandLogoUrl());

    const subject = `Weekly Team Sales Summary - ${summaryDateLabel}`;

    const html = `
<!DOCTYPE html>
<html bgcolor="#ffffff" style="background-color:#ffffff;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }
  body, table, td, p, a, div, span {
    margin: 0;
    padding: 0;
    border: 0;
    font-family: Arial, Helvetica, sans-serif;
  }
  body {
    background-color: #ffffff !important;
    color: #111111;
    -webkit-text-size-adjust: 100%;
    -ms-text-size-adjust: 100%;
  }
  .ExternalClass, .ReadMsgBody {
    width: 100%;
    background-color: #ffffff;
  }
  .wrapper {
    width: 100%;
    background-color: #ffffff !important;
    padding: 20px 0;
  }
  .container {
    max-width: 720px;
    margin: 0 auto;
    background-color: #ffffff !important;
    border: 0;
    border-radius: 16px;
    overflow: hidden;
  }
  .hero {
    background-color: #ea7425 !important;
  }
  .hero-table {
    width: 100%;
    background-color: #ea7425 !important;
  }
  .hero-table td {
    vertical-align: top;
    background-color: #ea7425 !important;
  }
  .hero-copy {
    padding: 24px 20px 20px 28px;
  }
  .hero-copy h1 {
    font-size: 24px;
    line-height: 1.2;
    color: #ffffff !important;
    margin: 0 0 6px;
  }
  .hero-copy p {
    font-size: 14px;
    line-height: 1.5;
    color: #fff4ea !important;
    margin: 0;
  }
  .hero-brand {
    padding: 20px 28px 20px 20px;
    text-align: right;
  }
  .brand-logo {
    width: 110px;
    height: auto;
    border: 0;
  }
  @media (prefers-color-scheme: dark) {
    body {
      background-color: #000000 !important;
      color: #ffffff !important;
    }
    .ExternalClass, .ReadMsgBody, .wrapper {
      background-color: #000000 !important;
    }
    .container, .content, .footer {
      background-color: #111111 !important;
    }
    .panel, .stat, .list li, .empty-state {
      background-color: #1e1e1e !important;
    }
    .card-title, .list strong {
      color: #ffffff !important;
    }
    .content {
      border-color: #9b3300 !important;
    }
    .meta, .stat-label, .list li, .footer {
      color: #d4d4d4 !important;
    }
    .hero, .hero-table, .hero-table td, .hero-copy, .hero-brand {
      background-color: #ea7425 !important;
    }
    .brand-logo {
      filter: brightness(1) !important;
    }
  }
  .content {
    padding: 28px 28px 34px;
    background-color: #ffffff !important;
    border-left: 1px solid #ea7425;
    border-right: 1px solid #ea7425;
    border-bottom: 1px solid #ea7425;
    border-radius: 0 0 16px 16px;
  }
  .panel {
    background-color: #f8f8f8 !important;
    border: 0;
    border-radius: 12px;
    padding: 18px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .list li {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 12px;
    font-size: 14px;
    color: #111111 !important;
  }
  .list li:last-child {
    margin-bottom: 0;
  }
  .empty-state {
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 14px 16px;
    color: #6b7280 !important;
    font-size: 14px;
    text-align: center;
  }
  .card-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 700;
    color: #111111 !important;
  }
  .meta {
    font-size: 13px;
    color: #6b7280 !important;
    margin-bottom: 10px;
  }
  .stats {
    font-size: 0;
    margin: 0 -6px;
  }
  .stat {
    display: inline-block;
    vertical-align: top;
    background-color: #f5f5f5 !important;
    border: 0;
    border-radius: 10px;
    padding: 10px 12px;
    min-width: 120px;
    width: calc(50% - 12px);
    margin: 0 6px 12px;
    box-sizing: border-box;
  }
  .stat-value {
    display: block;
    font-size: 16px;
    line-height: 1.3;
    font-weight: 700;
    color: inherit;
  }
  .stat-label {
    display: block;
    font-size: 12px;
    color: #6b7280 !important;
    margin-top: 4px;
    line-height: 1.4;
  }
  .cta {
    text-align: center;
    margin-top: 22px;
  }
  .cta a {
    display: inline-block;
    background-color: #ea7425 !important;
    color: #ffffff !important;
    text-decoration: none;
    font-weight: 700;
    font-size: 15px;
    padding: 12px 28px;
    border-radius: 40px;
  }
  .footer {
    background-color: #ffffff !important;
    padding: 0 28px 24px;
    text-align: center;
    font-size: 12px;
    color: #6b7280 !important;
  }
  @media only screen and (max-width: 600px) {
    .hero-copy, .hero-brand {
      display: table-cell !important;
      width: auto !important;
    }
    .hero-copy {
      padding: 20px 12px 20px 20px;
    }
    .hero-brand {
      padding: 20px 20px 20px 12px;
    }
    .brand-logo {
      width: 130px !important;
    }
    .content {
      padding: 20px;
    }
    .stat {
      width: 100% !important;
      min-width: 0 !important;
      margin: 0 0 8px !important;
    }
    .cta a {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
      text-align: center !important;
    }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#ffffff;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; min-height:100%;" bgcolor="#ffffff">
<tr><td style="background-color:#ffffff; padding:20px 0;" bgcolor="#ffffff">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
  <tr>
    <td align="center" bgcolor="#ffffff" style="background-color:#ffffff; padding:20px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:720px; background-color:#ffffff; border-radius:16px; overflow:hidden;" bgcolor="#ffffff">
        <tr>
          <td style="background-color:#ea7425; padding:0;" bgcolor="#ea7425">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ea7425" style="background-color:#ea7425;">
              <tr>
                <td style="background-color:#ea7425; vertical-align:top; padding:24px 20px 20px 28px;" bgcolor="#ea7425" valign="top">
                  <h1 style="color:#ffffff !important; margin:0 0 6px; font-size:24px; font-family:Arial,Helvetica,sans-serif;">Hello ${safeName}</h1>
                  <p style="color:#fff4ea !important; margin:0; font-size:14px; font-family:Arial,Helvetica,sans-serif;">Here is your team's weekly sales summary for <strong style="color:#ffffff;">${safeDateLabel}</strong>.</p>
                </td>
                <td style="background-color:#ea7425; vertical-align:top; text-align:right; padding:20px 28px 20px 20px;" bgcolor="#ea7425" valign="top" align="right">
                  <img src="${safeBrandLogoUrl}" alt="Intellisolar" width="110" style="width:110px; height:auto; border:0; display:block;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
        <td class="content" style="background-color:#ffffff; padding:28px 28px 34px;" bgcolor="#ffffff">
            <div class="panel" style="background-color:#f8f8f8; border:0; border-radius:12px; padding:18px;" bgcolor="#f8f8f8">
              ${renderList(
                rows,
                "No active weekly, monthly, or quarterly team sales targets for this period.",
                (row) => `
                  <div>
                    <h3 class="card-title">${escapeHtml(row.assigned_to_name || "Team Member")}</h3>
                    <div class="meta">${escapeHtml(row.report_name || "Sales Target")} · ${getSalesTargetPeriodLabel(row)}</div>
                    <div class="stats">
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#2563eb !important;">₹${escapeHtml(row.target_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Target</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#16a34a !important;">₹${escapeHtml(row.achieved_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Achieved</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#dc2626 !important;">₹${escapeHtml(row.remaining_amount)}</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Remaining</div></div>
                      <div class="stat"><div class="stat-value" style="display:block; font-size:16px; line-height:1.3; font-weight:700; color:#ca8a04 !important;">${escapeHtml(row.achievement_percent)}%</div><div class="stat-label" style="display:block; font-size:12px; line-height:1.4; color:#6b7280; margin-top:4px;">Progress</div></div>
                    </div>
                  </div>
                `,
              )}
            </div>
            <div class="cta" style="text-align:center; margin-top:22px;">
              <a href="${safeDashboardUrl}" style="display:inline-block; background-color:#ea7425 !important; color:#ffffff !important; text-decoration:none; font-weight:700; font-size:15px; padding:12px 28px; border-radius:40px;">Open CRM Dashboard</a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background-color:#ffffff; padding:0 28px 24px; text-align:center; font-size:12px; color:#6b7280; font-family:Arial,Helvetica,sans-serif;" bgcolor="#ffffff" align="center">This is an automated weekly summary.</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
    `;

    return { subject, html, text: `Weekly Team Sales Summary - ${summaryDateLabel}\nDashboard: ${CRM_DASHBOARD_URL}` };
  },

commissioningInvoiceAlert: ({
  recipientName,
  projectName,
  invoices,
  totalDueAmount,
  dashboardUrl,
}: {
  recipientName: string;
  projectName: string;
  invoices: Array<{
    pi_number: string;
    pi_date: string;
    total_amount: number;
    paid_amount: number;
    due_amount: number;
    status: string;
  }>;
  totalDueAmount: number;
  dashboardUrl?: string;
}) => {
  const fmt = (n: number) =>
    n.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const safeProject = escapeHtml(projectName);
  const resolvedDashboardUrl = dashboardUrl || process.env.FRONTEND_URL || "#";

  const subject = `Action Required: Outstanding Invoices for ${projectName} (Commissioning Stage)`;

  const getStatusStyles = (status: string) => {
    const s = status.toLowerCase();
    if (s === "paid") {
      return { bg: "#1f3b2d", color: "#86efac" };
    }
    if (s === "partially_paid") {
      return { bg: "#4a2a14", color: "#fdba74" };
    }
    return { bg: "#4b1f1f", color: "#fca5a5" };
  };

  const getStatusLabel = (status: string) =>
    status.toLowerCase() === "paid" ? "PAID" : "UNPAID";

  const invoiceCards = invoices.length
    ? invoices
    .map((inv) => {
      const statusStyle = getStatusStyles(inv.status);

      return `
        <li style="background-color:#252525 !important; border:1px solid #3a3a3a; border-radius:10px; padding:14px 16px; margin-bottom:12px; font-size:14px; color:#f5f5f5 !important;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:10px;">
            <tr>
              <td style="vertical-align:top; padding:0 8px 0 0;">
                <div style="color:#ffffff !important; font-size:16px; font-weight:700;">${escapeHtml(inv.pi_number)}</div>
                <div style="color:#d4d4d4 !important; font-size:13px; margin-top:4px;">PI Date: ${escapeHtml(inv.pi_date)}</div>
              </td>
              <td align="right" style="vertical-align:top; text-align:right; white-space:nowrap;">
                <span style="display:inline-block; padding:4px 10px; font-size:11px; font-weight:700; border-radius:999px; background:${statusStyle.bg}; color:${statusStyle.color};">
                  ${escapeHtml(getStatusLabel(inv.status))}
                </span>
              </td>
            </tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:separate;">
            <tr>
              <td style="padding:0 8px 8px 0; width:33.33%;">
                <div class="callout" style="background-color:#1f1f1f !important; border:1px solid #333333; border-radius:10px; padding:10px 12px; font-size:13px; line-height:1.5; color:#f5f5f5 !important;" bgcolor="#1f1f1f">Total<br><span class="highlight" style="color:#ffffff !important; font-weight:700;">₹${fmt(inv.total_amount)}</span></div>
              </td>
              <td style="padding:0 8px 8px 0; width:33.33%;">
                <div class="callout" style="background-color:#1f1f1f !important; border:1px solid #333333; border-radius:10px; padding:10px 12px; font-size:13px; line-height:1.5; color:#f5f5f5 !important;" bgcolor="#1f1f1f">Paid<br><span style="color:#86efac !important; font-weight:700;">₹${fmt(inv.paid_amount)}</span></div>
              </td>
              <td style="padding:0 0 8px; width:33.33%;">
                <div class="callout" style="background-color:#1f1f1f !important; border:1px solid #333333; border-radius:10px; padding:10px 12px; font-size:13px; line-height:1.5; color:#f5f5f5 !important;" bgcolor="#1f1f1f">Due<br><span style="color:#fdba74 !important; font-weight:700;">₹${fmt(inv.due_amount)}</span></div>
              </td>
            </tr>
          </table>
        </li>
      `;
    })
    .join("")
    : `<div class="callout" style="background-color:#252525 !important; border:1px dashed #4a4a4a; border-radius:10px; padding:14px 16px; font-size:14px; line-height:1.6; color:#d4d4d4 !important;" bgcolor="#252525">No outstanding invoices were found for this project.</div>`;

  const html = createEmailLayout({
    title: `Hello ${recipientName}`,
    subtitle: `Project <strong style="color:#ffffff !important;">${safeProject}</strong> has reached the commissioning stage.`,
    body: `
      <div class="panel" style="background-color:#1e1e1e !important; border:1px solid #333333; border-radius:12px; padding:18px;" bgcolor="#1e1e1e">
        <p class="body-copy" style="margin:0; font-size:14px; line-height:1.7; color:#d4d4d4 !important;">Your project has reached the commissioning stage. Please review the outstanding invoices below.</p>
      </div>
      <div class="panel" style="background-color:#1e1e1e !important; border:1px solid #333333; border-radius:12px; padding:18px;" bgcolor="#1e1e1e">
        <div class="callout" style="background-color:#252525 !important; border:1px solid #3a3a3a; border-radius:10px; padding:14px 16px; font-size:14px; line-height:1.6; color:#f5f5f5 !important;" bgcolor="#252525">
          <div class="muted" style="font-size:12px; color:#9ca3af !important; margin-bottom:6px;">Total Outstanding</div>
          <div class="highlight" style="font-size:28px; color:#ffffff !important; font-weight:700;">₹${fmt(totalDueAmount)}</div>
        </div>
      </div>
      <div class="panel" style="background-color:#1e1e1e !important; border:1px solid #333333; border-radius:12px; padding:18px;" bgcolor="#1e1e1e">
        <p class="body-copy" style="margin:0 0 14px; font-size:14px; line-height:1.7; color:#d4d4d4 !important;">Invoice Breakdown</p>
        <ul class="list" style="list-style:none; margin:0; padding:0;">
          ${invoiceCards}
        </ul>
      </div>
      <div class="cta" style="text-align:center; margin-top:22px;">
        <a href="${escapeHtml(resolvedDashboardUrl)}" style="display:inline-block; background-color:#ea7425 !important; color:#ffffff !important; text-decoration:none; font-weight:700; font-size:15px; padding:12px 28px; border-radius:40px;">Open CRM Dashboard</a>
      </div>
    `,
    footer: "This is an automated notification from CRM Platform.",
  });

  const text = `
Hello ${recipientName},

Project "${projectName}" has outstanding invoices.

Total Due: ₹${fmt(totalDueAmount)}

View Dashboard: ${resolvedDashboardUrl}
`;

  return { subject, html, text };
}
};
