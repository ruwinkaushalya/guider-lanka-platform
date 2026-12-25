/**
 * SMS Notification Templates & Helpers
 *
 * Centralizes all SMS message formatting and sending logic.
 * Each helper sends an SMS via the Twilio service and creates
 * an in-app notification in Firestore.
 */

const { sendSms } = require('./smsService');
const { db } = require('../firebaseAdmin');

/**
 * Send an SMS and optionally create an in-app notification.
 * All sends are fire-and-forget — errors are logged but never thrown.
 */
async function notify({ phone, message, recipientId, recipientRole, title, type = 'info' }) {
  // Fire-and-forget SMS
  if (phone) {
    sendSms(phone, message).catch(err => {
      console.error('[SMS-Notify] Failed to send SMS:', err.message);
    });
  }

  // Create in-app notification
  if (db && recipientId) {
    try {
      const notifId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await db.collection('notifications').doc(notifId).set({
        id: notifId,
        recipientId,
        recipientRole: recipientRole || 'guide',
        title: title || 'Notification',
        message,
        type,
        isRead: false,
        createdAt: new Date(),
      });
    } catch (err) {
      console.error('[SMS-Notify] Failed to create notification:', err.message);
    }
  }
}

// ─── Guide Lifecycle ────────────────────────────────────────────

function guideApproved(guide) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: Congratulations ${guide.name}! Your guide account has been approved. You can now accept tour assignments. Login to update your profile.`,
    recipientId: guide.id || guide.userId,
    recipientRole: 'guide',
    title: 'Account Approved',
    type: 'success',
  });
}

function guideRejected(guide) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: Hi ${guide.name}, your guide registration was not approved at this time. Please contact support for more information.`,
    recipientId: guide.id || guide.userId,
    recipientRole: 'guide',
    title: 'Registration Not Approved',
    type: 'error',
  });
}

function guideDeactivated(guide) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: Hi ${guide.name}, your guide account has been deactivated. Please contact support to reactivate.`,
    recipientId: guide.id || guide.userId,
    recipientRole: 'guide',
    title: 'Account Deactivated',
    type: 'warning',
  });
}

// ─── Agency Lifecycle ───────────────────────────────────────────

function agencyApproved(agency) {
  return notify({
    phone: agency.phone,
    message: `GUIDER-LANKA: Your agency "${agency.agencyName}" has been approved. You can now post tour requirements and hire guides. Login to get started.`,
    recipientId: agency.id || agency.userId,
    recipientRole: 'agency',
    title: 'Agency Approved',
    type: 'success',
  });
}

function agencyRejected(agency) {
  return notify({
    phone: agency.phone,
    message: `GUIDER-LANKA: Your agency "${agency.agencyName}" registration was not approved. Please contact support for details.`,
    recipientId: agency.id || agency.userId,
    recipientRole: 'agency',
    title: 'Registration Not Approved',
    type: 'error',
  });
}

function agencyDeactivated(agency) {
  return notify({
    phone: agency.phone,
    message: `GUIDER-LANKA: Your agency "${agency.agencyName}" has been deactivated. Please contact support to reactivate.`,
    recipientId: agency.id || agency.userId,
    recipientRole: 'agency',
    title: 'Agency Deactivated',
    type: 'warning',
  });
}

// ─── Job & Allocation ──────────────────────────────────────────

function guideSelectedForJob(guide, job, agency) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: You've been selected for "${job.title}" at ${job.destination} by ${agency?.agencyName || job.agencyName}. ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. Please accept or reject this offer.`,
    recipientId: guide.id,
    recipientRole: 'guide',
    title: 'New Job Offer',
    type: 'info',
  });
}

function allocationAccepted(guide, allocation) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: You've accepted the job "${allocation.jobTitle}". Tour starts on ${new Date(allocation.startDate).toLocaleDateString()}. Please be prepared!`,
    recipientId: guide.id,
    recipientRole: 'guide',
    title: 'Job Accepted',
    type: 'success',
  });
}

function allocationRejected(guide, allocation) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: You've declined the job "${allocation.jobTitle}". The agency will be notified to select another guide.`,
    recipientId: guide.id,
    recipientRole: 'guide',
    title: 'Job Declined',
    type: 'info',
  });
}

function allocationCompleted(guide, allocation) {
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: Great work! The job "${allocation.jobTitle}" has been marked as completed. Thank you for your service!`,
    recipientId: guide.id,
    recipientRole: 'guide',
    title: 'Job Completed',
    type: 'success',
  });
}

// ─── Feedback ──────────────────────────────────────────────────

function feedbackReceived(guide, feedback) {
  const stars = '★'.repeat(feedback.rating) + '☆'.repeat(5 - feedback.rating);
  return notify({
    phone: guide.phone,
    message: `GUIDER-LANKA: You received new feedback from ${feedback.guestName}!\nRating: ${stars}\n"${feedback.comment.slice(0, 120)}${feedback.comment.length > 120 ? '...' : ''}"`,
    recipientId: guide.id,
    recipientRole: 'guide',
    title: 'New Feedback Received',
    type: 'info',
  });
}

module.exports = {
  notify,
  guideApproved,
  guideRejected,
  guideDeactivated,
  agencyApproved,
  agencyRejected,
  agencyDeactivated,
  guideSelectedForJob,
  allocationAccepted,
  allocationRejected,
  allocationCompleted,
  feedbackReceived,
};
