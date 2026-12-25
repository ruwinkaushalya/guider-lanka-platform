const express = require('express');
const { db } = require('../firebaseAdmin');
const { sendSms } = require('../services/smsService');
const { guideSelectedForJob } = require('../services/smsNotifications');
const {
  filterEligibleGuides,
  rankEligibleGuides,
  recentJobsCount,
} = require('../services/fairnessScoring');

const router = express.Router();

/**
 * Find matched guides for a job using the shared fairness scoring engine.
 * Single source of truth — same formula as the frontend.
 * Composite: 0.6·fairness + 0.25·suitability + 0.15·rating.
 */
async function findMatchesForJob(job) {
  if (!db) return [];

  // Fetch all approved & available guides
  const guidesSnap = await db.collection('guides')
    .where('status', '==', 'approved')
    .where('availabilityStatus', '==', 'available')
    .get();
  let guides = guidesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  const guideIds = guides.map(g => g.id);
  let blockedDates = [];
  let allocations = [];

  // Firestore "in" queries only support up to 30 elements — chunk
  if (guideIds.length > 0) {
    for (let i = 0; i < guideIds.length; i += 30) {
      const chunk = guideIds.slice(i, i + 30);

      const blockedSnap = await db.collection('blockedDates')
        .where('guideId', 'in', chunk)
        .get();
      blockedDates.push(...blockedSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const allocSnap = await db.collection('allocations')
        .where('guideId', 'in', chunk)
        .get();
      allocations.push(...allocSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
  }

  // Use shared fairness engine: filter then rank
  const eligible = filterEligibleGuides(guides, job, allocations, blockedDates);
  const ranked = rankEligibleGuides(eligible, job, allocations);

  // Return ranked guides with match reasons for the UI
  return ranked.map(r => ({
    ...r.guide,
    scoreBreakdown: r.breakdown,
    matchReasons: {
      available: true,
      languageMatch: (job.requiredLanguages || []).some(l => (r.guide.languages || []).includes(l)),
      specializationMatch: (job.requiredSpecializations || []).some(s => (r.guide.specializations || []).includes(s)),
      districtMatch: r.guide.district === job.district,
      fairOpportunity: recentJobsCount(r.guide.id, allocations) === 0,
    },
  }));
}

/**
 * Create Firestore notifications + send SMS to matched guides for a new job.
 * Fire-and-forget: errors are logged but not thrown.
 */
async function notifyMatchedGuides(job, matchedGuides) {
  if (!db) return;

  const notifPromises = matchedGuides.map(async (guide) => {
    try {
      const notifId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await db.collection('notifications').doc(notifId).set({
        id: notifId,
        recipientId: guide.id,
        recipientRole: 'guide',
        title: 'New Tour Available',
        message: `A new tour "${job.title}" in ${job.destination} (${job.district}) from ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()} has been posted by ${job.agencyName}. You've been matched based on your skills and availability.`,
        link: `/guide/jobs?jobId=${job.id}`,
        data: { jobId: job.id, jobTitle: job.title, agencyId: job.agencyId, agencyName: job.agencyName },
        type: 'info',
        isRead: false,
        createdAt: new Date(),
      });

      if (guide.phone) {
        sendSms(guide.phone, `GUIDER-LANKA: You've been matched for "${job.title}" in ${job.destination}! ${job.agencyName} needs ${job.guidesNeeded} guide(s) from ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. Login to accept or reject.`).catch(err => {
          console.error('[SMS] Failed to send to', guide.phone, err.message);
        });
      }
    } catch (err) {
      console.error('[Notification] Failed to notify guide', guide.id, err.message);
    }
  });

  await Promise.allSettled(notifPromises);
}

/**
 * Create agency notification for a new job post.
 * Fire-and-forget: errors are logged but not thrown.
 */
async function notifyAgency(job, matchedCount) {
  if (!db || !job.agencyId) return;
  try {
    const notifId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await db.collection('notifications').doc(notifId).set({
      id: notifId,
      recipientId: job.agencyId,
      recipientRole: 'agency',
      title: 'Job Posted',
      message: `Your job posting "${job.title}" has been submitted. ${matchedCount} matched guide(s) have been notified.`,
      link: `/agency/matched/${job.id}`,
      data: { jobId: job.id, jobTitle: job.title },
      type: 'success',
      isRead: false,
      createdAt: new Date(),
    });
  } catch (err) {
    console.error('[Notification] Failed to notify agency', job.agencyId, err.message);
  }
}

// POST /api/jobs
router.post('/', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });

    const { title, destination, district, startDate, endDate, requiredLanguages, requiredSpecializations } = req.body;
    if (!title || !destination || !district || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    if (!Array.isArray(requiredLanguages) || requiredLanguages.length === 0) {
      return res.status(400).json({ success: false, message: 'requiredLanguages must be a non-empty array' });
    }
    if (!Array.isArray(requiredSpecializations) || requiredSpecializations.length === 0) {
      return res.status(400).json({ success: false, message: 'requiredSpecializations must be a non-empty array' });
    }

    const jobData = req.body;
    const jobId = `job-${Date.now()}`;
    const job = {
      id: jobId,
      ...jobData,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Create job
    await db.collection('jobs').doc(jobId).set(job);

    // 2. Find matched guides (blocking — we need the count for the response)
    const matchedGuides = await findMatchesForJob(job);

    // 3. Send notifications + SMS to matched guides (fire-and-forget)
    if (matchedGuides.length > 0) {
      notifyMatchedGuides(job, matchedGuides).catch(err => console.error('notifyMatchedGuides error:', err));
    }

    // 4. Notify agency (fire-and-forget)
    notifyAgency(job, matchedGuides.length).catch(err => console.error('notifyAgency error:', err));

    res.json({
      success: true,
      message: 'Job created and matches notified',
      job,
      matchedCount: matchedGuides.length,
      notifiedCount: matchedGuides.length,
    });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/jobs
router.get('/', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, jobs: [] });
    const snapshot = await db.collection('jobs').get();
    const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, jobs });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const doc = await db.collection('jobs').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, job: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/jobs/:id
router.put('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    await db.collection('jobs').doc(id).update({ ...updates, updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Job updated' });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/jobs/:id
router.delete('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    await db.collection('jobs').doc(req.params.id).update({ status: 'cancelled', updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Job cancelled' });
  } catch (error) {
    console.error('Cancel job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/jobs/:id/find-matches
// Comprehensive matching: filters by availability, blocked dates, allocation conflicts,
// language match, specialization match, then ranks by fairness (lowest jobs first).
router.post('/:id/find-matches', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, matches: [] });
    const { id } = req.params;
    const jobDoc = await db.collection('jobs').doc(id).get();
    if (!jobDoc.exists) return res.status(404).json({ success: false, message: 'Job not found' });
    const job = jobDoc.data();

    const matches = await findMatchesForJob(job);
    res.json({ success: true, matches });
  } catch (error) {
    console.error('Find matches error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/jobs/:id/select-guide
router.post('/:id/select-guide', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const { guideId } = req.body;
    const allocId = `alloc-${Date.now()}`;
    const jobDoc = await db.collection('jobs').doc(id).get();
    const job = jobDoc.data();
    const guideDoc = await db.collection('guides').doc(guideId).get();
    const guide = guideDoc.data();

    const allocation = {
      id: allocId,
      jobId: id,
      guideId,
      agencyId: job.agencyId,
      guideName: guide?.name || '',
      agencyName: job.agencyName || '',
      jobTitle: job.title || '',
      status: 'pending',
      allocationDate: new Date().toISOString(),
      startDate: job.startDate,
      endDate: job.endDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.collection('allocations').doc(allocId).set(allocation);
    await db.collection('jobs').doc(id).update({ status: 'assigned', updatedAt: new Date().toISOString() });

    // Create notification + send SMS
    guideSelectedForJob(guide || { id: guideId, name: '' }, job, { agencyName: job.agencyName });

    res.json({ success: true, message: 'Guide selected', allocation });
  } catch (error) {
    console.error('Select guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/jobs/:id/complete
router.patch('/:id/complete', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    await db.collection('jobs').doc(req.params.id).update({ status: 'completed', updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Job marked as completed' });
  } catch (error) {
    console.error('Complete job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
