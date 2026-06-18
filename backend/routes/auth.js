const express = require('express');
const router = express.Router();
const userModel = require('../models/users');
const auditLog = require('../models/auditLog');
const { verifyPassword, generateToken } = require('../utils/crypto');
const { requireAuth } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = req.app.locals.db;
    const user = userModel.getByEmail(db, email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    let valid = false;
    try {
      valid = verifyPassword(password, user.password_hash);
    } catch {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken();
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(); // 8 hours
    userModel.createSession(db, user.id, token, expiresAt);
    userModel.deleteExpiredSessions(db);

    auditLog.log(db, { userId: user.id, action: 'LOGIN', resourceType: 'user', resourceId: user.id });

    res.json({
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (req, res) => {
  try {
    const token = req.headers.authorization.slice(7);
    userModel.deleteSession(req.app.locals.db, token);
    auditLog.log(req.app.locals.db, { userId: req.user.id, action: 'LOGOUT', resourceType: 'user', resourceId: req.user.id });
    res.json({ data: { message: 'Logged out successfully' } });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ data: req.user });
});

module.exports = router;
