const express = require('express');
const router = express.Router();
const auditLog = require('../models/auditLog');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// GET /api/dashboard/stats
router.get('/stats', (req, res) => {
  try {
    const db = req.app.locals.db;
    const today = new Date().toISOString().slice(0, 10);

    const totalPatients = db.prepare('SELECT COUNT(*) as count FROM patients').get().count;
    const todayAppts = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE date = ? AND status != 'cancelled'").get(today).count;
    const upcomingAppts = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE date > ? AND status = 'scheduled'").get(today).count;
    const completedToday = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE date = ? AND status = 'completed'").get(today).count;

    const recentPatients = db.prepare(`
      SELECT id, first_name, last_name, dob, created_at FROM patients ORDER BY created_at DESC LIMIT 5
    `).all();

    const todaySchedule = db.prepare(`
      SELECT a.id, a.time, a.status, a.notes,
             p.first_name || ' ' || p.last_name AS patient_name,
             u.name AS provider_name
      FROM appointments a
      JOIN patients p ON p.id = a.patient_id
      JOIN users u ON u.id = a.provider_id
      WHERE a.date = ?
      ORDER BY a.time ASC
    `).all(today);

    const recentActivity = auditLog.getRecent(db, 10);

    res.json({
      data: {
        stats: { totalPatients, todayAppts, upcomingAppts, completedToday },
        recentPatients,
        todaySchedule,
        recentActivity,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

module.exports = router;
