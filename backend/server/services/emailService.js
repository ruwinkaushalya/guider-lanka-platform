const nodemailer = require('nodemailer');

let transporter = null;
let transportMode = null;

async function getTransporter() {
  if (transporter) return { transporter, transportMode };

  const {
    EMAIL_HOST,
    EMAIL_PORT,
    EMAIL_USER,
    EMAIL_PASS,
    EMAIL_FROM,
  } = process.env;

  // If real SMTP credentials are configured, use them
  if (EMAIL_HOST && EMAIL_USER && EMAIL_PASS) {
    transporter = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: parseInt(EMAIL_PORT || '587', 10),
      secure: EMAIL_PORT === '465',
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    });
    transportMode = 'real';
    console.log(`[Email] Real SMTP configured — ${EMAIL_HOST}`);
  } else {
    // Fallback: Ethereal test account (fake SMTP — emails viewable in browser)
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    transportMode = 'ethereal';
    console.log(`[Email] Ethereal SMTP ready — view emails at https://ethereal.email/login`);
    console.log(`[Email] Login: ${testAccount.user} / ${testAccount.pass}`);
  }

  return { transporter, transportMode };
}

async function sendEmail({ to, subject, html }) {
  try {
    const { transporter, transportMode } = await getTransporter();
    const fromName = process.env.EMAIL_FROM_NAME || 'GUIDER-LANKA';
    const fromAddr = process.env.EMAIL_FROM || 'noreply@guiderlanka.lk';

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddr}>`,
      to,
      subject,
      html,
    });

    let previewUrl = null;
    if (transportMode === 'ethereal') {
      previewUrl = nodemailer.getTestMessageUrl(info);
      console.log(`[Email] ✅ Sent to ${to} via Ethereal — preview: ${previewUrl}`);
    } else {
      console.log(`[Email] ✅ Sent to ${to} via ${process.env.EMAIL_HOST} — ID: ${info.messageId}`);
    }
    return { success: true, messageId: info.messageId, previewUrl, mode: transportMode };
  } catch (error) {
    console.error('[Email] ❌ Failed to send:', error.message);
    return { success: false, message: error.message };
  }
}

module.exports = { sendEmail, getTransporter };
