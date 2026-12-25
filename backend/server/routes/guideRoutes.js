const express = require('express');
const { db } = require('../firebaseAdmin');
const router = express.Router();

// GET /api/guides
router.get('/', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, guides: [] });
    const snapshot = await db.collection('guides').get();
    const guides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, guides });
  } catch (error) {
    console.error('Get guides error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/guides/:id
router.get('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const doc = await db.collection('guides').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Guide not found' });
    res.json({ success: true, guide: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Get guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/guides/:id
router.put('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    await db.collection('guides').doc(id).update({ ...updates, updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Guide updated' });
  } catch (error) {
    console.error('Update guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/guides/:id/availability
router.patch('/:id/availability', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const { status } = req.body;
    await db.collection('guides').doc(id).update({
      availabilityStatus: status,
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true, message: 'Availability updated' });
  } catch (error) {
    console.error('Availability error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/guides/:id/block-date
router.post('/:id/block-date', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const { date, reason } = req.body;
    const blockedId = `bd-${Date.now()}`;
    await db.collection('blockedDates').doc(blockedId).set({
      id: blockedId,
      guideId: id,
      date,
      reason: reason || 'Personal',
      createdAt: new Date().toISOString(),
    });
    res.json({ success: true, message: 'Date blocked', blockedDate: { id: blockedId } });
  } catch (error) {
    console.error('Block date error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/guides/:id/block-date/:date
router.delete('/:id/block-date/:date', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id, date } = req.params;
    const snapshot = await db.collection('blockedDates')
      .where('guideId', '==', id)
      .where('date', '==', date)
      .get();
    const batch = db.batch();
    snapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
    res.json({ success: true, message: 'Date unblocked' });
  } catch (error) {
    console.error('Unblock date error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/guides/:id/calendar
router.get('/:id/calendar', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, blockedDates: [], allocations: [] });
    const { id } = req.params;
    const [blockedSnap, allocSnap] = await Promise.all([
      db.collection('blockedDates').where('guideId', '==', id).get(),
      db.collection('allocations').where('guideId', '==', id).where('status', '==', 'confirmed').get(),
    ]);
    const blockedDates = blockedSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const allocations = allocSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ success: true, blockedDates, allocations });
  } catch (error) {
    console.error('Calendar error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
