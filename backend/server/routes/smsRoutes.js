const express = require('express');
const { sendSms } = require('../services/smsService');
const router = express.Router();

// Simple API key check to prevent abuse
const SMS_API_KEY = process.env.SMS_API_KEY || 'guider-lanka-dev-key';

function verifyApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'] || req.body?.apiKey;
  if (apiKey !== SMS_API_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  next();
}

// POST /api/sms/send
// Body: { to: string, message: string, apiKey: string }
router.post('/send', verifyApiKey, async (req, res) => {
  try {
    const { to, message } = req.body;

    if (!to || !message) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: to and message.',
      });
    }

    const result = await sendSms(to, message);

    if (result.success) {
      res.json({
        success: true,
        message: 'SMS sent successfully.',
        sid: result.sid,
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send SMS.',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('SMS route error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
    });
  }
});

// POST /api/sms/batch
// Body: { messages: Array<{ to: string, message: string }>, apiKey: string }
router.post('/batch', verifyApiKey, async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing or empty messages array.',
      });
    }

    const results = await Promise.allSettled(
      messages.map(({ to, message }) => sendSms(to, message))
    );

    const sent = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
    const failed = results.length - sent;

    res.json({
      success: true,
      message: `${sent} SMS sent, ${failed} failed.`,
      sent,
      failed,
      total: results.length,
    });
  } catch (error) {
    console.error('SMS batch route error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
    });
  }
});

module.exports = router;
