const nodemailer = require('nodemailer');
const logger = require('./logger');

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

// ── Budget Alert Email ─────────────────────────────────────────────────────
const sendBudgetAlert = async (to, tripTitle, percent, spent, budget) => {
  if (!process.env.SMTP_USER) {
    logger.warn('SMTP not configured. Budget alert email skipped.');
    return;
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Plan2Go" <${process.env.FROM_EMAIL}>`,
      to,
      subject: `⚠️ Budget Alert: ${tripTitle}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: auto; padding: 24px;">
          <h2 style="color: #4F46E5;">✈ Plan2Go Budget Alert</h2>
          <p>Your trip <strong>${tripTitle}</strong> has used <strong>${percent}%</strong> of your budget.</p>
          <div style="background: #FEF3C7; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p>💰 Spent: <strong>$${spent.toFixed(2)}</strong></p>
            <p>🎯 Budget: <strong>$${budget.toFixed(2)}</strong></p>
            <p>📊 Used: <strong>${percent}%</strong></p>
          </div>
          <p style="color: #6B7280; font-size: 12px;">Plan2Go — Budget-Friendly Travel Planner</p>
        </div>
      `,
    });
    logger.info(`Budget alert sent to ${to}`);
  } catch (err) {
    logger.error(`Failed to send budget alert: ${err.message}`);
  }
};

// ── Trip Share Email ──────────────────────────────────────────────────────
const sendTripShareEmail = async (to, senderName, tripTitle, shareUrl) => {
  if (!process.env.SMTP_USER) return;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Plan2Go" <${process.env.FROM_EMAIL}>`,
      to,
      subject: `${senderName} shared a trip with you: ${tripTitle}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: auto; padding: 24px;">
          <h2 style="color: #4F46E5;">✈ Plan2Go Trip Invitation</h2>
          <p><strong>${senderName}</strong> has shared their trip itinerary with you!</p>
          <h3>${tripTitle}</h3>
          <a href="${shareUrl}" style="
            display: inline-block; background: #4F46E5; color: white;
            padding: 12px 24px; border-radius: 8px; text-decoration: none;
            font-weight: bold; margin: 16px 0;">
            View Itinerary →
          </a>
          <p style="color: #6B7280; font-size: 12px;">Plan2Go — Budget-Friendly Travel Planner</p>
        </div>
      `,
    });
    logger.info(`Trip share email sent to ${to}`);
  } catch (err) {
    logger.error(`Failed to send share email: ${err.message}`);
  }
};

module.exports = { sendBudgetAlert, sendTripShareEmail };
