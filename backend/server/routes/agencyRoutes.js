const express = require('express');
const { db } = require('../firebaseAdmin');
const router = express.Router();

// GET /api/agencies
router.get('/', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, agencies: [] });
    const snapshot = await db.collection('agencies').get();
    const agencies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, agencies });
  } catch (error) {
    console.error('Get agencies error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/agencies/:id
router.get('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const doc = await db.collection('agencies').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Agency not found' });
    res.json({ success: true, agency: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Get agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/agencies/:id
router.put('/:id', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    await db.collection('agencies').doc(id).update({ ...updates, updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Agency updated' });
  } catch (error) {
    console.error('Update agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
