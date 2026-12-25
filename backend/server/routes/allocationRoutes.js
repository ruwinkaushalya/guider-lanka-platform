const express = require('express');
const { db } = require('../firebaseAdmin');
const { allocationAccepted, allocationRejected, allocationCompleted } = require('../services/smsNotifications');
const router = express.Router();

// GET /api/allocations
router.get('/', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, allocations: [] });
    const snapshot = await db.collection('allocations').get();
    const allocations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, allocations });
  } catch (error) {
    console.error('Get allocations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/allocations/:id
router.get('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const doc = await db.collection('allocations').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Allocation not found' });
    res.json({ success: true, allocation: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Get allocation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/allocations/:id/accept
router.patch('/:id/accept', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const allocDoc = await db.collection('allocations').doc(id).get();
    if (!allocDoc.exists) return res.status(404).json({ success: false, message: 'Allocation not found' });
    const alloc = allocDoc.data();
    await db.collection('allocations').doc(id).update({ status: 'confirmed', updatedAt: new Date().toISOString() });
    await db.collection('jobs').doc(alloc.jobId).update({ status: 'assigned', updatedAt: new Date().toISOString() });
    // Send SMS + in-app notification to guide
    const guideDoc = await db.collection('guides').doc(alloc.guideId).get();
    const guide = guideDoc.data();
    if (guide) allocationAccepted(guide, alloc);
    res.json({ success: true, message: 'Allocation accepted' });
  } catch (error) {
    console.error('Accept allocation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/allocations/:id/reject
router.patch('/:id/reject', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const allocDoc = await db.collection('allocations').doc(id).get();
    const alloc = allocDoc.exists ? allocDoc.data() : null;
    await db.collection('allocations').doc(id).update({ status: 'rejected', updatedAt: new Date().toISOString() });
    // Send SMS + in-app notification to guide
    if (alloc) {
      const guideDoc = await db.collection('guides').doc(alloc.guideId).get();
      const guide = guideDoc.data();
      if (guide) allocationRejected(guide, alloc);
    }
    res.json({ success: true, message: 'Allocation rejected' });
  } catch (error) {
    console.error('Reject allocation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/allocations/:id/complete
router.patch('/:id/complete', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const allocDoc = await db.collection('allocations').doc(id).get();
    const alloc = allocDoc.exists ? allocDoc.data() : null;
    await db.collection('allocations').doc(id).update({ status: 'completed', updatedAt: new Date().toISOString() });
    // Send SMS + in-app notification to guide
    if (alloc) {
      const guideDoc = await db.collection('guides').doc(alloc.guideId).get();
      const guide = guideDoc.data();
      if (guide) allocationCompleted(guide, alloc);
    }
    res.json({ success: true, message: 'Allocation completed' });
  } catch (error) {
    console.error('Complete allocation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
