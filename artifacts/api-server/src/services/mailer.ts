import nodemailer from "nodemailer";

export type MailDelivery = "sent" | "not_configured" | "failed";

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

/** Absolute link into the web app, based on PUBLIC_APP_URL. */
export function appUrl(path: string): string {
  const base = new URL(process.env.PUBLIC_APP_URL || "https://careerconnect.vn");
  if (base.protocol !== "https:" && base.protocol !== "http:") throw new Error("PUBLIC_APP_URL must use HTTP or HTTPS.");
  return new URL(path, base.origin).toString();
}

/** Whether the SMTP settings are complete enough to try. */
export function mailConfigured(): boolean {
  const env = (name: string) => process.env[name]?.trim();
  const port = Number(env("SMTP_PORT"));
  return !!env("SMTP_HOST") && !!env("SMTP_FROM_EMAIL") && Number.isInteger(port) && port > 0 && port <= 65535 && !!env("SMTP_USER") === !!process.env.SMTP_PASSWORD;
}

/**
 * Sends one transactional e-mail with the SMTP settings in the environment.
 * Never throws and never logs addresses or bodies: callers only learn whether it went out.
 */
export async function sendMail(mail: { to: string; subject: string; text: string; html: string }): Promise<MailDelivery> {
  if (!mailConfigured()) return "not_configured";
  const host = process.env.SMTP_HOST!.trim();
  const fromEmail = process.env.SMTP_FROM_EMAIL!.trim();
  const username = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT);
  try {
    const fromName = process.env.SMTP_FROM_NAME?.trim() || "CareerConnect.vn";
    const transporter = nodemailer.createTransport({
      host, port, secure: port === 465,
      ...(username ? { auth: { user: username, pass: password } } : {}),
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    });
    await transporter.sendMail({ from: `"${fromName.replace(/["\r\n]/g, "")}" <${fromEmail}>`, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
    return "sent";
  } catch {
    return "failed";
  }
}
