import nodemailer from 'nodemailer';

/**
 * Outgoing mail for password resets.
 *
 * SMTP is optional. When SMTP_HOST is set the message is sent through that server;
 * otherwise nothing is sent and the caller is told so, which lets a new install work
 * without mail credentials. The reset link is still valid in both cases; without SMTP
 * the server prints it so the owner can open it directly.
 */

let transport = null;

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST?.trim());

const getTransport = () => {
  if (!transport) {
    const port = Number.parseInt(process.env.SMTP_PORT, 10) || 587;
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // 465 is implicit TLS; 587 starts in the clear and upgrades with STARTTLS.
      secure: port === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });
  }
  return transport;
};

const fromAddress = () => process.env.MAIL_FROM || 'Ledger <no-reply@ledger.local>';

export async function sendPasswordResetEmail({ to, name, link, minutes }) {
  if (!isMailConfigured()) return { sent: false, reason: 'not_configured' };

  const greeting = name ? `Hi ${name},` : 'Hi,';
  await getTransport().sendMail({
    from: fromAddress(),
    to,
    subject: 'Reset your Ledger password',
    text: `${greeting}

Someone asked to reset the password for your Ledger account.

Open this link to choose a new password (valid for ${minutes} minutes):
${link}

If this was not you, ignore this email; your password stays the same.`,
    html: `<p>${greeting}</p>
<p>Someone asked to reset the password for your Ledger account.</p>
<p><a href="${link}">Choose a new password</a> (valid for ${minutes} minutes)</p>
<p>If this was not you, ignore this email; your password stays the same.</p>`,
  });

  return { sent: true };
}
