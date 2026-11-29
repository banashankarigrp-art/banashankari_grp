import nodemailer from 'nodemailer';
import { ENV } from '../config/env.js';

export interface EnquiryEmailPayload {
  referenceId: string;
  category: string;
  customerName: string;
  email: string;
  phone: string;
  details?: Record<string, any>;
  adminEmailOverride?: string;
}

const escapeHtml = (val: unknown): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDetailsRowsHtml = (details?: Record<string, any>): string => {
  if (!details || typeof details !== 'object') return '';
  return Object.entries(details)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([key, value]) => {
      const label = key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase());
      return `
        <tr>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;width:36%;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(value)}</td>
        </tr>`;
    })
    .join('');
};

const formatDetailsText = (details?: Record<string, any>): string => {
  if (!details || typeof details !== 'object') return '';
  return Object.entries(details)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
};

const createTransporter = () => {
  if (!ENV.SMTP_HOST || !ENV.SMTP_USER || !ENV.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: ENV.SMTP_HOST,
    port: ENV.SMTP_PORT,
    secure: ENV.SMTP_SECURE,
    auth: {
      user: ENV.SMTP_USER,
      pass: ENV.SMTP_PASS,
    },
  });
};

export const sendEnquiryEmails = async (payload: EnquiryEmailPayload): Promise<void> => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn(
      `[Email] SMTP credentials not configured (SMTP_HOST/SMTP_USER/SMTP_PASS). Skipping email notifications for ${payload.referenceId}.`
    );
    return;
  }

  const { referenceId, category, customerName, email, phone, details, adminEmailOverride } = payload;
  const adminRecipient = adminEmailOverride || ENV.ADMIN_NOTIFICATION_EMAIL;
  const extraRowsHtml = formatDetailsRowsHtml(details);
  const extraText = formatDetailsText(details);
  const submittedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const formSummaryTable = `
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px;">
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;width:36%;">Reference ID</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;font-weight:700;">${escapeHtml(referenceId)}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;">Submitted On</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(submittedAt)}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;">Service / Category</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;text-transform:uppercase;">${escapeHtml(category)}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;">Full Name</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(customerName)}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;">Phone Number</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;"><a href="tel:${escapeHtml(phone)}" style="color:#0b1b33;font-weight:600;">${escapeHtml(phone)}</a></td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;color:#334155;">Email Address</td>
        <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;"><a href="mailto:${escapeHtml(email)}" style="color:#0b1b33;">${escapeHtml(email)}</a></td>
      </tr>
      ${extraRowsHtml}
    </table>
  `;

  const userHtml = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b1b33;color:#ffffff;padding:20px 24px;">
        <h2 style="margin:0;font-size:18px;color:#fbbf24;">Banashankari Enterprises</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#cbd5e1;">Real Estate &amp; Constructions • Bengaluru</p>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;">Dear <strong>${escapeHtml(customerName)}</strong>,</p>
        <p>Thank you for reaching out to <strong>Banashankari Enterprises</strong>! We have received your enquiry and our team will get back to you soon.</p>
        <p style="margin-bottom:4px;font-weight:600;">Here is a copy of your submitted form:</p>
        ${formSummaryTable}
        <p style="margin-top:20px;font-size:12px;color:#475569;">
          For urgent assistance, you can reach Ramesh S H directly at <strong>${escapeHtml(ENV.INITIAL_ADMIN_PHONE)}</strong>.
        </p>
      </div>
    </div>
  `;

  const userText = [
    `Dear ${customerName},`,
    '',
    'Thank you for reaching out to Banashankari Enterprises! We have received your enquiry and our team will get back to you soon.',
    '',
    'Copy of your submitted form:',
    `Reference ID: ${referenceId}`,
    `Submitted On: ${submittedAt}`,
    `Category: ${category}`,
    `Name: ${customerName}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    extraText,
  ]
    .filter(Boolean)
    .join('\n');

  const adminHtml = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0b1b33;color:#ffffff;padding:20px 24px;">
        <h2 style="margin:0;font-size:18px;color:#fbbf24;">New Customer Enquiry Received</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#cbd5e1;">Reference: ${escapeHtml(referenceId)}</p>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;padding:12px;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;color:#78350f;">
          <strong>Customer Alert:</strong> <strong>${escapeHtml(customerName)}</strong> (Phone: <strong>${escapeHtml(phone)}</strong>) has submitted a new <strong>${escapeHtml(category.toUpperCase())}</strong> enquiry. Please contact them soon.
        </p>
        <p style="margin-bottom:4px;font-weight:600;">Submitted Form Details:</p>
        ${formSummaryTable}
      </div>
    </div>
  `;

  const adminText = [
    `New Enquiry Received (${referenceId})`,
    `Customer: ${customerName} | Phone: ${phone} | Email: ${email}`,
    `Category: ${category}`,
    `Submitted On: ${submittedAt}`,
    extraText,
  ]
    .filter(Boolean)
    .join('\n');

  const results = await Promise.allSettled([
    transporter.sendMail({
      from: ENV.SMTP_FROM,
      to: email,
      subject: `Thank you for your enquiry (${referenceId}) — Banashankari Enterprises`,
      text: userText,
      html: userHtml,
    }),
    transporter.sendMail({
      from: ENV.SMTP_FROM,
      to: adminRecipient,
      replyTo: email,
      subject: `New Enquiry (${referenceId}) from ${customerName} (${phone})`,
      text: adminText,
      html: adminHtml,
    }),
  ]);

  results.forEach((result, index) => {
    const target = index === 0 ? `user (${email})` : `admin (${adminRecipient})`;
    if (result.status === 'rejected') {
      console.error(`[Email] Failed sending ${referenceId} notification to ${target}:`, result.reason);
    }
  });
};
