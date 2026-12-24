import nodemailer from "nodemailer";
import { env } from "./env";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function sendEmail(to: string, subject: string, text: string, action: { label: string; url: string }) {
  if (!env.smtp.url) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_URL غير مضبوط، ولا يمكن إرسال البريد");
    console.info(`[بريد تجريبي] ${subject} → ${action.url}`);
    return;
  }
  await nodemailer.createTransport(env.smtp.url).sendMail({
    from: env.smtp.from, to, subject,
    text: `${text}\n\n${action.url}`,
    html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.8;color:#141b34;max-width:520px;margin:auto;padding:24px"><p style="font-size:24px;font-weight:bold;color:#2446C8;margin:0 0 16px">متاح</p><p>${escape(text)}</p><p><a href="${escape(action.url)}" style="display:inline-block;background:#2446C8;color:#fff;text-decoration:none;padding:12px 24px;border-radius:12px">${escape(action.label)}</a></p></div>`,
  });
}
