import nodemailer from "nodemailer";

export type CompanyReviewDecision = "approved" | "changes_requested" | "rejected";
export type CompanyReviewEmailDelivery = "sent" | "not_configured" | "failed";

type CompanyReviewEmailInput = {
  to: string;
  companyName: string;
  decision: CompanyReviewDecision;
  reason: string | null;
};

const DECISION_LABELS: Record<CompanyReviewDecision, string> = {
  approved: "Hồ sơ doanh nghiệp đã được duyệt",
  changes_requested: "Hồ sơ doanh nghiệp cần bổ sung thông tin",
  rejected: "Hồ sơ doanh nghiệp chưa được duyệt",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function buildCompanyReviewEmail(input: Omit<CompanyReviewEmailInput, "to">) {
  const label = DECISION_LABELS[input.decision];
  const reason = input.reason?.trim() || "";
  const baseUrl = process.env.PUBLIC_APP_URL || "https://careerconnect.vn";
  const parsedBaseUrl = new URL(baseUrl);
  if (parsedBaseUrl.protocol !== "https:" && parsedBaseUrl.protocol !== "http:") {
    throw new Error("PUBLIC_APP_URL must use HTTP or HTTPS.");
  }
  const portalUrl = new URL("/employer/settings", parsedBaseUrl.origin).toString();
  const text = [
    `Xin chào ${input.companyName},`,
    "",
    label + ".",
    ...(reason ? ["", `Nội dung phản hồi: ${reason}`] : []),
    "",
    `Xem thông tin trong cổng doanh nghiệp: ${portalUrl}`,
    "",
    "CareerConnect.vn",
  ].join("\n");
  const html = `<p>Xin chào ${escapeHtml(input.companyName)},</p><p><strong>${escapeHtml(label)}.</strong></p>${reason ? `<p>Nội dung phản hồi: ${escapeHtml(reason)}</p>` : ""}<p><a href="${escapeHtml(portalUrl)}">Mở cổng doanh nghiệp</a></p><p>CareerConnect.vn</p>`;
  return {
    subject: `[CareerConnect] ${label}`,
    text,
    html,
  };
}

export async function sendCompanyReviewEmail(input: CompanyReviewEmailInput): Promise<CompanyReviewEmailDelivery> {
  const host = process.env.SMTP_HOST?.trim();
  const portValue = process.env.SMTP_PORT?.trim();
  const fromEmail = process.env.SMTP_FROM_EMAIL?.trim();
  const username = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const port = Number(portValue);

  if (!host || !portValue || !fromEmail || !Number.isInteger(port) || port < 1 || port > 65535) {
    return "not_configured";
  }
  if ((username && !password) || (!username && password)) return "not_configured";

  try {
    const mail = buildCompanyReviewEmail(input);
    const fromName = process.env.SMTP_FROM_NAME?.trim() || "CareerConnect.vn";
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      ...(username ? { auth: { user: username, pass: password } } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transporter.sendMail({
      from: `"${fromName.replace(/["\r\n]/g, "")}" <${fromEmail}>`,
      to: input.to,
      ...mail,
    });
    return "sent";
  } catch {
    // Do not log or return SMTP errors, message bodies, addresses, or review data.
    return "failed";
  }
}
