const userModel = require('../models/users');

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = header.slice(7);
  const session = userModel.getSession(req.app.locals.db, token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  if (new Date(session.expires_at) < new Date()) {
    userModel.deleteSession(req.app.locals.db, token);
    return res.status(401).json({ error: 'Session expired' });
  }
  req.user = { id: session.userId, name: session.name, email: session.email, role: session.role };
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
