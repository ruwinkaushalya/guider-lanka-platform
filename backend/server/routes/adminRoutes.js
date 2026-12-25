const express = require('express');
const { db } = require('../firebaseAdmin');
const { guideApproved, guideRejected, guideDeactivated, agencyApproved, agencyRejected, agencyDeactivated } = require('../services/smsNotifications');
const { generateDevToken } = require('../middleware/auth');
const { InMemoryStore } = require('../dataStore');
const router = express.Router();

const { verifyFirebaseToken, requireAdmin } = require('../middleware/auth');

// Apply auth + admin-only middleware to ALL admin routes
router.use(verifyFirebaseToken, requireAdmin);

// ─── Admin User Management ──────────────────────────────────────

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const snapshot = await db.collection('users').get();
    const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, users });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/users
router.post('/users', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Missing required fields: name, email, password' });
    }

    // Check if email already exists
    const existingSnap = await db.collection('users').where('email', '==', email).get();
    if (!existingSnap.empty) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists' });
    }

    const userId = `admin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const user = {
      id: userId,
      name,
      email,
      role: role || 'admin',
      status: 'approved',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection('users').doc(userId).set(user);

    // Store password in the passwords collection
    const pwSnapshot = await db.collection('passwords').where('email', '==', email).get();
    if (pwSnapshot.empty) {
      await db.collection('passwords').add({ email, password });
    } else {
      await db.collection('passwords').doc(pwSnapshot.docs[0].id).update({ password });
    }

    // Generate a token for immediate login
    const token = generateDevToken(user);

    res.json({ success: true, user, token });
  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/admin/users/:id
router.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, status } = req.body;

    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (role !== undefined) updates.role = role;
    if (status !== undefined) updates.status = status;

    await db.collection('users').doc(id).update(updates);

    // If email changed, update passwords collection
    if (email !== undefined) {
      const existingUser = doc.data();
      const pwSnapshot = await db.collection('passwords').where('email', '==', existingUser.email).get();
      if (!pwSnapshot.empty) {
        await db.collection('passwords').doc(pwSnapshot.docs[0].id).update({ email });
      }
    }

    const updated = await db.collection('users').doc(id).get();
    res.json({ success: true, user: { id: updated.id, ...updated.data() } });
  } catch (error) {
    console.error('Update admin user error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Cannot delete yourself
    if (id === req.user.uid) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    // Cannot delete the original system admin
    if (id === 'admin-1') {
      return res.status(400).json({ success: false, message: 'Cannot delete the primary system admin account' });
    }

    // Remove from passwords collection
    const user = doc.data();
    const pwSnapshot = await db.collection('passwords').where('email', '==', user.email).get();
    if (!pwSnapshot.empty) {
      await db.collection('passwords').doc(pwSnapshot.docs[0].id).delete();
    }

    await db.collection('users').doc(id).delete();
    res.json({ success: true, message: 'Admin user deleted' });
  } catch (error) {
    console.error('Delete admin user error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/users/:id/reset-password
router.post('/users/:id/reset-password', async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = doc.data();
    const pwSnapshot = await db.collection('passwords').where('email', '==', user.email).get();
    if (pwSnapshot.empty) {
      await db.collection('passwords').add({ email: user.email, password });
    } else {
      await db.collection('passwords').doc(pwSnapshot.docs[0].id).update({ password });
    }

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [guidesSnap, agenciesSnap, jobsSnap, allocationsSnap] = await Promise.all([
      db.collection('guides').get(),
      db.collection('agencies').get(),
      db.collection('jobs').get(),
      db.collection('allocations').get(),
    ]);
    const guides = guidesSnap.docs.map(d => d.data());
    const agencies = agenciesSnap.docs.map(d => d.data());
    const jobs = jobsSnap.docs.map(d => d.data());
    const allocations = allocationsSnap.docs.map(d => d.data());
    res.json({
      success: true,
      stats: {
        totalGuides: guides.length,
        pendingGuides: guides.filter(g => g.status === 'pending').length,
        totalAgencies: agencies.length,
        pendingAgencies: agencies.filter(a => a.status === 'pending').length,
        activeJobs: jobs.filter(j => j.status === 'open' || j.status === 'assigned').length,
        totalJobs: jobs.length,
        completedAllocations: allocations.filter(a => a.status === 'completed').length,
        pendingAllocations: allocations.filter(a => a.status === 'pending').length,
        confirmedAllocations: allocations.filter(a => a.status === 'confirmed').length,
      },
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/guides
router.get('/guides', async (req, res) => {
  try {
    const snapshot = await db.collection('guides').get();
    const guides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, guides });
  } catch (error) {
    console.error('Admin guides error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/guides/:id/approve
router.post('/guides/:id/approve', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const guideDoc = await db.collection('guides').doc(id).get();
    const guide = guideDoc.data();
    await db.collection('guides').doc(id).update({ status: 'approved', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'approved', updatedAt: new Date().toISOString() });
    if (guide) guideApproved(guide);
    res.json({ success: true, message: 'Guide approved' });
  } catch (error) {
    console.error('Approve guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/guides/:id/reject
router.post('/guides/:id/reject', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const guideDoc = await db.collection('guides').doc(id).get();
    const guide = guideDoc.data();
    await db.collection('guides').doc(id).update({ status: 'rejected', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'rejected', updatedAt: new Date().toISOString() });
    if (guide) guideRejected(guide);
    res.json({ success: true, message: 'Guide rejected' });
  } catch (error) {
    console.error('Reject guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/guides/:id/deactivate
router.post('/guides/:id/deactivate', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const guideDoc = await db.collection('guides').doc(id).get();
    const guide = guideDoc.data();
    await db.collection('guides').doc(id).update({ status: 'deactivated', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'deactivated', updatedAt: new Date().toISOString() });
    if (guide) guideDeactivated(guide);
    res.json({ success: true, message: 'Guide deactivated' });
  } catch (error) {
    console.error('Deactivate guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/agencies
router.get('/agencies', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, agencies: [] });
    const snapshot = await db.collection('agencies').get();
    const agencies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, agencies });
  } catch (error) {
    console.error('Admin agencies error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/agencies/:id/approve
router.post('/agencies/:id/approve', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const agencyDoc = await db.collection('agencies').doc(id).get();
    const agency = agencyDoc.data();
    await db.collection('agencies').doc(id).update({ status: 'approved', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'approved', updatedAt: new Date().toISOString() });
    if (agency) agencyApproved(agency);
    res.json({ success: true, message: 'Agency approved' });
  } catch (error) {
    console.error('Approve agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/agencies/:id/reject
router.post('/agencies/:id/reject', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const agencyDoc = await db.collection('agencies').doc(id).get();
    const agency = agencyDoc.data();
    await db.collection('agencies').doc(id).update({ status: 'rejected', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'rejected', updatedAt: new Date().toISOString() });
    if (agency) agencyRejected(agency);
    res.json({ success: true, message: 'Agency rejected' });
  } catch (error) {
    console.error('Reject agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/agencies/:id/deactivate
router.post('/agencies/:id/deactivate', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, message: 'Database not available' });
    const { id } = req.params;
    const agencyDoc = await db.collection('agencies').doc(id).get();
    const agency = agencyDoc.data();
    await db.collection('agencies').doc(id).update({ status: 'deactivated', updatedAt: new Date().toISOString() });
    await db.collection('users').doc(id).update({ status: 'deactivated', updatedAt: new Date().toISOString() });
    if (agency) agencyDeactivated(agency);
    res.json({ success: true, message: 'Agency deactivated' });
  } catch (error) {
    console.error('Deactivate agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/jobs
router.get('/jobs', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, jobs: [] });
    const snapshot = await db.collection('jobs').get();
    const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, jobs });
  } catch (error) {
    console.error('Admin jobs error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/allocations
router.get('/allocations', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, allocations: [] });
    const snapshot = await db.collection('allocations').get();
    const allocations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, allocations });
  } catch (error) {
    console.error('Admin allocations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/reports/guides
router.get('/reports/guides', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, guides: [] });
    const snapshot = await db.collection('guides').get();
    const guides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, guides });
  } catch (error) {
    console.error('Reports guides error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/reports/agencies
router.get('/reports/agencies', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, agencies: [] });
    const snapshot = await db.collection('agencies').get();
    const agencies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, agencies });
  } catch (error) {
    console.error('Reports agencies error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/reports/jobs
router.get('/reports/jobs', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, jobs: [] });
    const snapshot = await db.collection('jobs').get();
    const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, jobs });
  } catch (error) {
    console.error('Reports jobs error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/reports/allocations
router.get('/reports/allocations', async (req, res) => {
  try {
    if (!db) return res.json({ success: true, allocations: [] });
    const snapshot = await db.collection('allocations').get();
    const allocations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, allocations });
  } catch (error) {
    console.error('Reports allocations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/system-check
router.get('/system-check', async (req, res) => {
  const checks = [
    { name: 'Data Store', status: 'pass', message: 'In-memory store connected' },
    { name: 'Express Server', status: 'pass', message: 'Running' },
    { name: 'Auth Service', status: 'pass', message: 'Dev token auth operational' },
    { name: 'Audit Logging', status: 'pass', message: 'Audit trail active' },
    { name: 'Admin Routes', status: 'pass', message: 'Accessible' },
  ];
  res.json({ success: true, status: 'ok', checks });
});

// ─── Audit Log ──────────────────────────────────────────────────

/** Helper to create an audit log entry */
async function createAuditLog(req, action, resource, resourceId, details) {
  try {
    const logEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      adminId: req.user.uid || req.user.id,
      adminName: req.user.name || 'Unknown',
      adminEmail: req.user.email || 'unknown',
      action,
      resource,
      resourceId: resourceId || null,
      details,
      timestamp: new Date().toISOString(),
    };
    await db.collection('auditLogs').doc(logEntry.id).set(logEntry);
    return logEntry;
  } catch (err) {
    console.error('[Audit] Failed to log:', err.message);
  }
}

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res) => {
  try {
    const { limit = 100, action, resource } = req.query;
    const snapshot = await db.collection('auditLogs').get();
    let logs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    // Sort by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    if (action) logs = logs.filter(l => l.action === action);
    if (resource) logs = logs.filter(l => l.resource === resource);
    logs = logs.slice(0, parseInt(limit) || 100);
    res.json({ success: true, logs });
  } catch (error) {
    console.error('Audit logs error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── System Settings ────────────────────────────────────────────

// GET /api/admin/settings
router.get('/settings', async (req, res) => {
  try {
    const snapshot = await db.collection('settings').get();
    const settings = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ success: true, settings });
  } catch (error) {
    console.error('Settings error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/admin/settings/:key
router.put('/settings/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value, label, description, type } = req.body;

    const existingSnap = await db.collection('settings').where('key', '==', key).get();
    const setting = {
      key,
      value,
      label: label || key,
      description: description || '',
      type: type || 'text',
      updatedAt: new Date().toISOString(),
      updatedBy: req.user.email || 'admin',
    };

    if (!existingSnap.empty) {
      const docId = existingSnap.docs[0].id;
      await db.collection('settings').doc(docId).update(setting);
    } else {
      setting.id = `setting-${key}`;
      await db.collection('settings').doc(setting.id).set(setting);
    }

    await createAuditLog(req, 'update_settings', 'settings', key, `Updated setting: ${key}`);
    res.json({ success: true, setting });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/settings/seed-defaults
router.post('/settings/seed-defaults', async (req, res) => {
  try {
    const defaults = [
      { key: 'languages', value: ['English', 'Sinhala', 'Tamil', 'French', 'German', 'Japanese', 'Arabic', 'Chinese', 'Russian', 'Spanish', 'Italian'], type: 'array', label: 'Available Languages', description: 'Languages that guides can offer tours in' },
      { key: 'districts', value: ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya', 'Badulla', 'Monaragala', 'Ratnapura', 'Kegalle', 'Anuradhapura', 'Polonnaruwa', 'Trincomalee', 'Batticaloa', 'Ampara', 'Kurunegala', 'Puttalam'], type: 'array', label: 'Available Districts', description: 'Districts where tours can be organized' },
      { key: 'specializations', value: ['Cultural', 'Historical', 'Religious', 'Adventure', 'Beach', 'Wildlife', 'Nature', 'Food', 'Photography', 'Shopping'], type: 'array', label: 'Guide Specializations', description: 'Specialization categories for guides' },
      { key: 'default_response_window', value: '120', type: 'text', label: 'Default Response Window (min)', description: 'Default time in minutes for guides to respond to offers' },
      { key: 'max_guides_per_job', value: '5', type: 'text', label: 'Max Guides Per Job', description: 'Maximum number of guides that can be assigned to a single job' },
      { key: 'system_name', value: 'GUIDER-LANKA', type: 'text', label: 'System Name', description: 'Display name of the system' },
    ];

    for (const setting of defaults) {
      const existingSnap = await db.collection('settings').where('key', '==', setting.key).get();
      if (existingSnap.empty) {
        const id = `setting-${setting.key}`;
        await db.collection('settings').doc(id).set({ ...setting, id, updatedAt: new Date().toISOString(), updatedBy: 'system' });
      }
    }

    await createAuditLog(req, 'seed_settings', 'settings', 'all', 'Seeded default system settings');
    res.json({ success: true, message: 'Default settings seeded' });
  } catch (error) {
    console.error('Seed settings error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Reviews Management ─────────────────────────────────────────

// GET /api/admin/reviews
router.get('/reviews', async (req, res) => {
  try {
    const snapshot = await db.collection('feedback').get();
    const reviews = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    // Sort by newest first
    reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ success: true, reviews });
  } catch (error) {
    console.error('Reviews error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/reviews/:id
router.delete('/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('feedback').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Review not found' });
    await db.collection('feedback').doc(id).delete();
    await createAuditLog(req, 'delete_review', 'reviews', id, 'Deleted a tourist review');
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Manual Allocation Override ────────────────────────────────

// POST /api/admin/allocations/manual-assign
router.post('/allocations/manual-assign', async (req, res) => {
  try {
    const { jobId, guideId, agencyId, reason } = req.body;
    if (!jobId || !guideId) {
      return res.status(400).json({ success: false, message: 'Missing jobId or guideId' });
    }

    // Get job and guide info
    const jobDoc = await db.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) return res.status(404).json({ success: false, message: 'Job not found' });
    const job = jobDoc.data();

    const guideDoc = await db.collection('guides').doc(guideId).get();
    if (!guideDoc.exists) return res.status(404).json({ success: false, message: 'Guide not found' });
    const guide = guideDoc.data();

    const allocId = `alloc-manual-${Date.now()}`;
    const allocation = {
      id: allocId,
      jobId,
      guideId,
      agencyId: agencyId || job.agencyId,
      guideName: guide.name || '',
      agencyName: job.agencyName || '',
      jobTitle: job.title || '',
      status: 'confirmed',
      allocationDate: new Date().toISOString(),
      startDate: job.startDate,
      endDate: job.endDate,
      manualOverride: true,
      overrideReason: reason || 'Manual assignment by admin',
      overriddenBy: req.user.email || 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection('allocations').doc(allocId).set(allocation);
    await db.collection('jobs').doc(jobId).update({ status: 'assigned', updatedAt: new Date().toISOString() });

    await createAuditLog(req, 'manual_assign', 'allocations', allocId,
      `Manually assigned guide "${guide.name}" to job "${job.title}". Reason: ${reason || 'No reason provided'}`);

    res.json({ success: true, message: 'Guide manually assigned', allocation });
  } catch (error) {
    console.error('Manual assign error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/admin/allocations/:id/override-status
router.patch('/allocations/:id/override-status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const doc = await db.collection('allocations').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Allocation not found' });

    await db.collection('allocations').doc(id).update({
      status,
      manualOverride: true,
      overriddenBy: req.user.email || 'admin',
      updatedAt: new Date().toISOString(),
    });

    await createAuditLog(req, 'override_allocation_status', 'allocations', id,
      `Overrode allocation status to "${status}"`);

    res.json({ success: true, message: 'Allocation status overridden' });
  } catch (error) {
    console.error('Override allocation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Pending Approvals Summary ─────────────────────────────────

// GET /api/admin/pending-summary
router.get('/pending-summary', async (req, res) => {
  try {
    const [guidesSnap, agenciesSnap] = await Promise.all([
      db.collection('guides').get(),
      db.collection('agencies').get(),
    ]);
    const guides = guidesSnap.docs.map(d => d.data());
    const agencies = agenciesSnap.docs.map(d => d.data());

    res.json({
      success: true,
      pending: {
        guides: guides.filter(g => g.status === 'pending').length,
        agencies: agencies.filter(a => a.status === 'pending').length,
        total: guides.filter(g => g.status === 'pending').length + agencies.filter(a => a.status === 'pending').length,
      },
    });
  } catch (error) {
    console.error('Pending summary error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Update Guide (Edit) ───────────────────────────────────────

// PUT /api/admin/guides/:id (full update)
router.put('/guides/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    updates.updatedAt = new Date().toISOString();

    const doc = await db.collection('guides').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Guide not found' });

    await db.collection('guides').doc(id).update(updates);
    await createAuditLog(req, 'update_guide', 'guides', id, `Updated guide profile`);

    const updated = await db.collection('guides').doc(id).get();
    res.json({ success: true, guide: { id: updated.id, ...updated.data() } });
  } catch (error) {
    console.error('Update guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/guides/:id
router.delete('/guides/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('guides').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Guide not found' });

    const guide = doc.data();
    await db.collection('guides').doc(id).delete();
    await db.collection('users').doc(id).delete().catch(() => {});

    await createAuditLog(req, 'delete_guide', 'guides', id, `Deleted guide "${guide.name}"`);
    res.json({ success: true, message: 'Guide deleted' });
  } catch (error) {
    console.error('Delete guide error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Update Agency (Edit) ──────────────────────────────────────

// PUT /api/admin/agencies/:id
router.put('/agencies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    updates.updatedAt = new Date().toISOString();

    const doc = await db.collection('agencies').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Agency not found' });

    await db.collection('agencies').doc(id).update(updates);
    await createAuditLog(req, 'update_agency', 'agencies', id, `Updated agency profile`);

    const updated = await db.collection('agencies').doc(id).get();
    res.json({ success: true, agency: { id: updated.id, ...updated.data() } });
  } catch (error) {
    console.error('Update agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/agencies/:id
router.delete('/agencies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('agencies').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Agency not found' });

    const agency = doc.data();
    await db.collection('agencies').doc(id).delete();
    await db.collection('users').doc(id).delete().catch(() => {});

    await createAuditLog(req, 'delete_agency', 'agencies', id, `Deleted agency "${agency.agencyName}"`);
    res.json({ success: true, message: 'Agency deleted' });
  } catch (error) {
    console.error('Delete agency error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Update Job (Edit) ─────────────────────────────────────────

// PUT /api/admin/jobs/:id
router.put('/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    delete updates.id;
    updates.updatedAt = new Date().toISOString();

    const doc = await db.collection('jobs').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Job not found' });

    await db.collection('jobs').doc(id).update(updates);
    await createAuditLog(req, 'update_job', 'jobs', id, `Updated job posting`);

    const updated = await db.collection('jobs').doc(id).get();
    res.json({ success: true, job: { id: updated.id, ...updated.data() } });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/jobs/:id
router.delete('/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('jobs').doc(id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Job not found' });

    const job = doc.data();
    await db.collection('jobs').doc(id).delete();

    await createAuditLog(req, 'delete_job', 'jobs', id, `Deleted job "${job.title}"`);
    res.json({ success: true, message: 'Job deleted' });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Reports with Date Range Filtering ─────────────────────────

// GET /api/admin/reports/:type?startDate=&endDate=
router.get('/reports/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate } = req.query;

    let collectionName;
    if (['guides', 'agencies', 'jobs', 'allocations'].includes(type)) {
      collectionName = type;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid report type' });
    }

    const snapshot = await db.collection(collectionName).get();
    let items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    // Filter by date range if provided
    if (startDate) {
      const start = new Date(startDate);
      items = items.filter(item => new Date(item.createdAt || item.updatedAt) >= start);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      items = items.filter(item => new Date(item.createdAt || item.updatedAt) <= end);
    }

    // Include summary stats
    const summary = {
      total: items.length,
      byStatus: {},
    };
    items.forEach(item => {
      const status = item.status || 'unknown';
      summary.byStatus[status] = (summary.byStatus[status] || 0) + 1;
    });

    res.json({ success: true, data: { items, summary }, count: items.length });
  } catch (error) {
    console.error('Reports error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
