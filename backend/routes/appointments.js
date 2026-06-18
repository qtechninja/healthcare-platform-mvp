const express = require('express');
const router = express.Router();
const appointmentModel = require('../models/appointments');
const auditLog = require('../models/auditLog');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// GET /api/appointments
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { date, providerId, status, startDate, endDate } = req.query;
    let appointments;
    if (startDate && endDate) {
      appointments = appointmentModel.getByDateRange(db, startDate, endDate);
    } else {
      appointments = appointmentModel.getAll(db, { date, providerId, status });
    }
    res.json({ data: appointments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// GET /api/appointments/:id
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const appt = appointmentModel.getById(db, req.params.id);
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ data: appt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointment' });
  }
});

// POST /api/appointments
router.post('/', (req, res) => {
  try {
    const { patientId, providerId, date, time, status, notes } = req.body;
    if (!patientId || !providerId || !date || !time) {
      return res.status(400).json({ error: 'Patient, provider, date, and time are required' });
    }
    const db = req.app.locals.db;
    const appt = appointmentModel.create(db, { patientId, providerId, date, time, status, notes });
    auditLog.log(db, { userId: req.user.id, action: 'CREATE', resourceType: 'appointment', resourceId: appt.id });
    res.status(201).json({ data: appt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

// PUT /api/appointments/:id
router.put('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { patientId, providerId, date, time, status, notes } = req.body;
    const appt = appointmentModel.update(db, req.params.id, { patientId, providerId, date, time, status, notes });
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    auditLog.log(db, { userId: req.user.id, action: 'UPDATE', resourceType: 'appointment', resourceId: appt.id });
    res.json({ data: appt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

// DELETE /api/appointments/:id
router.delete('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const existing = appointmentModel.getById(db, req.params.id);
    if (!existing) return res.status(404).json({ error: 'Appointment not found' });
    appointmentModel.remove(db, req.params.id);
    auditLog.log(db, { userId: req.user.id, action: 'DELETE', resourceType: 'appointment', resourceId: req.params.id });
    res.json({ data: { message: 'Appointment cancelled' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

module.exports = router;
