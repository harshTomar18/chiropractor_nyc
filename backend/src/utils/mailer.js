import nodemailer from 'nodemailer';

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

export async function sendEmail({ from, to, cc, bcc, replyTo, subject, html, text }) {
  try {
    const mailOptions = {
      from: from || process.env.SMTP_FROM || 'chiropractornyc.co <info@chiropractorsnearme.co>',
      to,
      subject,
      html,
      text,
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
