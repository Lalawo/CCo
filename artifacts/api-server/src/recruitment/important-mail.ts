/**
 * E-mail for the things a person would regret missing (ENG-10): interviews, messages, results, approvals, invitations.
 * The in-app notification comes first; whoever has not opened it after a few minutes gets one e-mail with everything waiting.
 * Nothing goes out at night, to locked accounts, or to people who turned it off on the notifications page.
 */
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { appUrl, escapeHtml, mailConfigured, sendMail, type MailDelivery } from "../services/mailer";
import { QUIET_FROM, QUIET_TO, vnHour } from "./match-push";

export const IMPORTANT_TYPES = [
  "interview_scheduled", "interview_changed", "interview_answered", "application_stage_changed", "application_message", "application_received", "offer_answered", "job_invitation",
  "company_invited", "company_reviewed", "posting_rejected", "posting_removed", "school_access_approved", "school_access_rejected", "support_reply",
  "internship_confirmation_requested", "internship_grade_published", "internship_request_message", "event_cancelled", "event_changed",
];
/** Time to read it in the app first. */
const WAIT_MINUTES = 10;
/** At most one of these e-mails per person per hour; the next one carries what gathered meanwhile. */
const GAP_MINUTES = 60;
const MAX_LINES = 8;

type Send = (mail: { to: string; subject: string; text: string; html: string }) => Promise<MailDelivery>;
const isQuiet = () => { const h = vnHour(); return h >= QUIET_FROM || h < QUIET_TO; };

/** Sends what is due and returns how many e-mails went out. `options` exists for tests. */
export async function runImportantMail(options: { quiet?: boolean; send?: Send } = {}): Promise<number> {
  if (options.quiet ?? isQuiet()) return 0;
  // Without a mail server, or the site's own address for the links, nothing is marked as sent; a day later it is too old to matter.
  if (!options.send && (!mailConfigured() || !process.env["PUBLIC_APP_URL"]?.trim())) return 0;
  const send = options.send ?? sendMail;
  const types = sql.join(IMPORTANT_TYPES.map((t) => sql`${t}`), sql`, `);
  const waiting = sql`n.type in (${types}) and n.read_at is null and n.emailed_at is null and n.created_at > now() - interval '1 day'`;
  const people = await db.execute<{ user_id: string; email: string; full_name: string; account_type: string | null }>(sql`
    select u.id as user_id, u.email, u.full_name, u.account_type from users u
    where u.status = 'active' and u.deleted_at is null
      and exists (select 1 from notifications n where n.user_id = u.id and ${waiting} and n.created_at < now() - make_interval(mins => ${WAIT_MINUTES}))
      and not exists (select 1 from notifications n where n.user_id = u.id and n.emailed_at > now() - make_interval(mins => ${GAP_MINUTES}) and n.type in (${types}))
      and coalesce((select np.important_email from notification_preferences np where np.user_id = u.id), true)
    order by u.id limit 200`);
  let sent = 0;
  for (const person of people.rows) {
    // Claiming first means two servers never send the same thing twice.
    const { rows: items } = await db.execute<{ title: string; body: string | null; link: string | null }>(sql`
      with claimed as (update notifications n set emailed_at = now() where n.user_id = ${person.user_id} and ${waiting} returning n.id, n.title, n.body, n.link)
      select title, body, link from claimed order by id desc`);
    if (!items.length) continue;
    const portal = (link: string) => appUrl(person.account_type === "student" ? link.replace(/^\/candidate(?=\/|\?|$)/, "/student") : link);
    const lines = items.slice(0, MAX_LINES).map((n) => ({ title: n.title, body: n.body ?? "", url: portal(n.link ?? "/") }));
    const more = items.length - lines.length;
    const settings = portal(person.account_type === "employer" ? "/employer/notifications" : person.account_type === "school" ? "/school-admin/notifications" : "/candidate/notifications");
    const subject = (items.length === 1 ? items[0]!.title : `${items.length} việc mới cần bạn xem trên C-Co`).replace(/[\r\n]+/g, " ").slice(0, 150);
    const delivery = await send({
      to: person.email, subject,
      text: `Chào ${person.full_name},\n\n${lines.map((l) => [l.title, l.body, l.url].filter(Boolean).join("\n")).join("\n\n")}${more > 0 ? `\n\nvà ${more} thông báo khác.` : ""}\n\nTắt email này hoặc đổi cách nhận: ${settings}`,
      html: `<p>Chào ${escapeHtml(person.full_name)},</p><ul>${lines.map((l) => `<li style="margin-bottom:12px"><a href="${escapeHtml(l.url)}"><strong>${escapeHtml(l.title)}</strong></a>${l.body ? `<br>${escapeHtml(l.body)}` : ""}</li>`).join("")}</ul>${more > 0 ? `<p>và ${more} thông báo khác.</p>` : ""}<p style="color:#667085;font-size:13px"><a href="${escapeHtml(settings)}">Tắt email này hoặc đổi cách nhận</a></p>`,
    });
    if (delivery === "sent") sent++;
  }
  return sent;
}
