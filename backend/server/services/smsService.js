/**
 * Twilio SMS Service
 *
 * Sends real SMS messages via the Twilio API.
 * Requires the following environment variables:
 *   TWILIO_ACCOUNT_SID  — Your Twilio Account SID
 *   TWILIO_AUTH_TOKEN   — Your Twilio Auth Token
 *   TWILIO_PHONE_NUMBER — Your Twilio phone number (e.g. +1234567890)
 *
 * If any variable is missing, the service falls back to console logging.
 */

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

let client = null;

if (accountSid && authToken) {
  try {
    const twilio = require('twilio');
    client = twilio(accountSid, authToken);
    console.log('[SMS] Twilio client initialized successfully');
  } catch (error) {
    console.warn('[SMS] Failed to initialize Twilio client:', error.message);
  }
} else {
  console.warn('[SMS] Twilio credentials not configured. SMS will be logged to console instead.');
  console.warn('[SMS] Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in your .env file.');
}

/**
 * Send an SMS message via Twilio.
 * @param {string} to - Recipient phone number (E.164 format, e.g. +94771234567)
 * @param {string} body - Message text (max 1600 characters)
 * @returns {Promise<{success: boolean, sid?: string, error?: string}>}
 */
async function sendSms(to, body) {
  if (!client) {
    console.log(`[SMS-LOG] To: ${to}\nMessage: ${body}\n---`);
    return { success: true, sid: 'console-logged', error: null };
  }

  try {
    // Normalize Sri Lankan phone numbers to E.164 format
    let normalizedTo = to.replace(/\s+/g, '');
    if (normalizedTo.startsWith('0')) {
      normalizedTo = '+94' + normalizedTo.substring(1);
    } else if (!normalizedTo.startsWith('+')) {
      normalizedTo = '+94' + normalizedTo;
    }

    const message = await client.messages.create({
      body,
      from: twilioPhoneNumber,
      to: normalizedTo,
    });

    console.log(`[SMS] Sent successfully. SID: ${message.sid}`);
    return { success: true, sid: message.sid, error: null };
  } catch (error) {
    console.error(`[SMS] Failed to send to ${to}:`, error.message);
    // Still log the message so it's not lost
    console.log(`[SMS-FALLBACK] To: ${to}\nMessage: ${body}\n---`);
    return { success: false, sid: null, error: error.message };
  }
}

module.exports = { sendSms };
