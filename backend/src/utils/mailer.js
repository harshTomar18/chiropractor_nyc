import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FINDINJURY_LOGO_PATH = path.resolve(
  __dirname,
  '../../../frontend/public/New-Logo-findinjury-3.png'
);

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT) || 587;
    const isGmail = String(process.env.SMTP_HOST || '').toLowerCase().includes('gmail');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: isGmail
          ? String(process.env.SMTP_PASS).replace(/[\s-]+/g, '')
          : String(process.env.SMTP_PASS),
      },
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

export async function verifySmtpConnection() {
  try {
    await getTransporter().verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function sendEmail({ from, to, cc, bcc, replyTo, subject, html, text, attachments }) {
  try {
    const resolvedAttachments = Array.isArray(attachments) ? [...attachments] : [];
    if (
      html &&
      String(html).includes('cid:findinjury-logo') &&
      fs.existsSync(FINDINJURY_LOGO_PATH) &&
      !resolvedAttachments.some((a) => a.cid === 'findinjury-logo')
    ) {
      resolvedAttachments.push({
        filename: 'New-Logo-findinjury-3.png',
        path: FINDINJURY_LOGO_PATH,
        cid: 'findinjury-logo',
      });
    }

    const mailOptions = {
      from: from || process.env.SMTP_FROM || 'Find Injury Care <info@chiropractorsnearme.co>',
      to,
      subject,
      html,
      text,
      ...(resolvedAttachments.length ? { attachments: resolvedAttachments } : {}),
    };
    if (cc) mailOptions.cc = cc;
    if (bcc) mailOptions.bcc = bcc;
    if (replyTo) mailOptions.replyTo = replyTo;

    const info = await getTransporter().sendMail(mailOptions);
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    console.error('[Mailer Error]', err.message);
    return { ok: false, error: err.message };
  }
}
