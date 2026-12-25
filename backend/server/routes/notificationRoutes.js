const express = require('express');
const { db } = require('../firebaseAdmin');
const { sendEmail } = require('../services/emailService');
const router = express.Router();

// GET /api/notifications
router.get('/', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, notifications: [] });
    const snapshot = await db.collection('notifications').get();
    const notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, notifications });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    await db.collection('notifications').doc(req.params.id).update({ isRead: true, updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { recipientId } = req.body;
    if (!recipientId) return res.status(400).json({ success: false, message: 'Missing recipientId' });
    const snapshot = await db.collection('notifications')
      .where('recipientId', '==', recipientId)
      .where('isRead', '==', false)
      .get();
    const batch = db.batch();
    snapshot.docs.forEach(d => batch.update(d.ref, { isRead: true, updatedAt: new Date().toISOString() }));
    await batch.commit();
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/notifications/send-email — send email notification to a guide
router.post('/send-email', async (req, res) => {
  try {
    const { to, guideName, jobTitle, destination, agencyName, startDate, endDate } = req.body;
    if (!to || !guideName) {
      return res.status(400).json({ success: false, message: 'Missing required fields: to, guideName' });
    }

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #0d9488, #0f766e); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 22px;">GUIDER-LANKA</h1>
          <p style="color: #ccfbf1; margin: 4px 0 0; font-size: 14px;">Smart Tour Guide Allocation</p>
        </div>
        <div style="background: #fff; border: 1px solid #e2e8f0; border-top: none; padding: 28px; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1e293b; margin: 0 0 16px;">New Tour Available!</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">Hi <strong>${guideName}</strong>,</p>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">A new tour has been posted that matches your skills and availability:</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <table style="width: 100%; font-size: 14px;">
              <tr><td style="color: #64748b; padding: 4px 0;">Tour:</td><td style="color: #1e293b; font-weight: 600;">${jobTitle}</td></tr>
              <tr><td style="color: #64748b; padding: 4px 0;">Destination:</td><td style="color: #1e293b;">${destination}</td></tr>
              <tr><td style="color: #64748b; padding: 4px 0;">Agency:</td><td style="color: #1e293b;">${agencyName}</td></tr>
              <tr><td style="color: #64748b; padding: 4px 0;">Dates:</td><td style="color: #1e293b;">${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}</td></tr>
            </table>
          </div>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">You've been matched based on your <strong>skills, experience, and fair opportunity score</strong>. Please log in to view the offer and accept or decline.</p>
          <div style="text-align: center; margin: 24px 0;">
            <a href="http://localhost:3000/guide/jobs" style="background: #0d9488; color: #fff; text-decoration: none; padding: 12px 32px; border-radius: 24px; font-weight: 600; font-size: 15px; display: inline-block;">View My Jobs</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 24px;">This is an automated notification from GUIDER-LANKA.</p>
        </div>
      </div>
    `;

    const result = await sendEmail({
      to,
      subject: `New Tour: ${jobTitle} at ${destination} — GUIDER-LANKA`,
      html,
    });

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('[Email] Send error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
