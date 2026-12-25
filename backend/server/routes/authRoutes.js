const express = require('express');
const { auth, db, isFirebaseAdminInitialized } = require('../firebaseAdmin');
const { verifyFirebaseToken, generateDevToken } = require('../middleware/auth');
const router = express.Router();

// POST /api/auth/register-guide
// Body: { email, password, name, ...profileData }
// Note: Actual registration is handled client-side via Firebase Auth.
// This endpoint is kept for any server-side post-registration logic.
router.post('/register-guide', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid, email, name, ...profileData } = req.body;

    if (!uid || !email) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: uid and email.',
        code: 'MISSING_FIELDS',
      });
    }

    // Verify the caller is the same user
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'You can only register your own account.',
        code: 'FORBIDDEN',
      });
    }

    if (isFirebaseAdminInitialized && auth) {
      try {
        const userRecord = await auth.getUser(uid);
        return res.json({
          success: true,
          message: 'Guide registration verified on server.',
          user: { uid: userRecord.uid, email: userRecord.email },
        });
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: 'Firebase user not found.',
          code: 'USER_NOT_FOUND',
        });
      }
    }

    // Fallback when Firebase Admin is not configured
    res.json({
      success: true,
      message: 'Guide registration endpoint (Firebase Admin not configured).',
    });
  } catch (error) {
    console.error('Register guide error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
      code: 'INTERNAL_ERROR',
    });
  }
});

// POST /api/auth/register-agency
router.post('/register-agency', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid, email, name, ...profileData } = req.body;

    if (!uid || !email) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: uid and email.',
        code: 'MISSING_FIELDS',
      });
    }

    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'You can only register your own account.',
        code: 'FORBIDDEN',
      });
    }

    if (isFirebaseAdminInitialized && auth) {
      try {
        const userRecord = await auth.getUser(uid);
        return res.json({
          success: true,
          message: 'Agency registration verified on server.',
          user: { uid: userRecord.uid, email: userRecord.email },
        });
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: 'Firebase user not found.',
          code: 'USER_NOT_FOUND',
        });
      }
    }

    res.json({
      success: true,
      message: 'Agency registration endpoint (Firebase Admin not configured).',
    });
  } catch (error) {
    console.error('Register agency error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
      code: 'INTERNAL_ERROR',
    });
  }
});

// POST /api/auth/dev-login
// Body: { email, password }
// Dev-mode login: authenticates against the in-memory/local password store
// and returns a signed dev token for subsequent API calls.
router.post('/dev-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Missing email or password.',
        code: 'MISSING_FIELDS',
      });
    }

    // Find user across users, agencies, and guides collections
    let user = null;
    let userId = null;

    const collectionsToCheck = ['users', 'agencies', 'guides'];
    for (const col of collectionsToCheck) {
      try {
        const snap = await db.collection(col).where('email', '==', email).get();
        if (!snap.empty && snap.docs.length > 0) {
          user = snap.docs[0].data();
          userId = snap.docs[0].id;
          break;
        }
      } catch (e) {
        // ignore and continue
      }
    }

    // Fallback: scan collections without where support (in-memory store)
    if (!user) {
      for (const col of collectionsToCheck) {
        const allSnap = await db.collection(col).get();
        const matched = allSnap.docs.find(d => d.data().email === email);
        if (matched) {
          user = matched.data();
          userId = matched.id;
          break;
        }
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.', code: 'INVALID_CREDENTIALS' });
    }

    // normalize user fields
    user.id = user.id || userId;

    // Check status
    if (user.status === 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been rejected.',
        code: 'ACCOUNT_REJECTED',
      });
    }
    if (user.status === 'deactivated') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    // Verify password
    let pwSnap = await db.collection('passwords').where('email', '==', email).get();
    if (pwSnap.empty) {
      // Fallback: scan all password records
      const allPwSnap = await db.collection('passwords').get();
      const matchedPw = allPwSnap.docs.filter(d => d.data().email === email);
      if (matchedPw.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials.',
          code: 'INVALID_CREDENTIALS',
        });
      }
      pwSnap = { docs: [matchedPw[0]], empty: false, size: 1 };
    }

    const pwDoc = pwSnap.docs[0];
    const pwData = pwDoc.data();

    if (pwData.password !== password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
        code: 'INVALID_CREDENTIALS',
      });
    }

    // Ensure role is present for agencies/guides
    if (!user.role) {
      if (user.agencyName) user.role = 'agency';
      else if (user.userId && user.userId.startsWith('guide')) user.role = 'guide';
      else user.role = user.role || 'user';
    }

    // Generate dev token and respond
    const token = generateDevToken({ id: user.id, email: user.email, role: user.role, name: user.name || user.agencyName || '' , status: user.status || 'approved' });

    res.json({
      success: true,
      message: 'Login successful.',
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        name: user.name || user.agencyName || '',
        displayName: user.name || user.agencyName || '',
        role: user.role,
        status: user.status || 'approved',
      },
      token,
    });
  } catch (error) {
    console.error('Dev login error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
      code: 'INTERNAL_ERROR',
    });
  }
});

// POST /api/auth/login
// Body: { idToken } (Firebase ID token from client)
router.post('/login', async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Missing idToken.',
        code: 'MISSING_FIELDS',
      });
    }

    if (!isFirebaseAdminInitialized || !auth) {
      return res.status(503).json({
        success: false,
        message: 'Firebase Admin is not configured.',
        code: 'FIREBASE_ADMIN_NOT_INITIALIZED',
      });
    }

    const decodedToken = await auth.verifyIdToken(idToken);
    const userRecord = await auth.getUser(decodedToken.uid);

    res.json({
      success: true,
      message: 'Login successful.',
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        photoURL: userRecord.photoURL,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
      code: 'INVALID_TOKEN',
    });
  }
});

// GET /api/auth/me
// Requires Authorization: Bearer <idToken>
router.get('/me', verifyFirebaseToken, async (req, res) => {
  try {
    if (!isFirebaseAdminInitialized || !auth) {
      return res.status(503).json({
        success: false,
        message: 'Firebase Admin is not configured.',
        code: 'FIREBASE_ADMIN_NOT_INITIALIZED',
      });
    }

    const userRecord = await auth.getUser(req.user.uid);

    res.json({
      success: true,
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        photoURL: userRecord.photoURL,
        emailVerified: userRecord.emailVerified,
      },
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
      code: 'INTERNAL_ERROR',
    });
  }
});

module.exports = router;
