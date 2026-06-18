const express = require('express');
const router = express.Router();
const patientModel = require('../models/patients');
const auditLog = require('../models/auditLog');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// GET /api/patients
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { search } = req.query;
    const patients = search ? patientModel.search(db, search) : patientModel.getAll(db);
    res.json({ data: patients });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// GET /api/patients/:id
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const patient = patientModel.getById(db, req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    auditLog.log(db, { userId: req.user.id, action: 'VIEW', resourceType: 'patient', resourceId: patient.id });
    res.json({ data: patient });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

// POST /api/patients
router.post('/', (req, res) => {
  try {
    const { firstName, lastName, dob, phone, email, medicalHistory } = req.body;
    if (!firstName || !lastName || !dob) {
      return res.status(400).json({ error: 'First name, last name, and date of birth are required' });
    }
    const db = req.app.locals.db;
    const patient = patientModel.create(db, { firstName, lastName, dob, phone, email, medicalHistory });
    auditLog.log(db, { userId: req.user.id, action: 'CREATE', resourceType: 'patient', resourceId: patient.id });
    res.status(201).json({ data: patient });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create patient' });
  }
});

// PUT /api/patients/:id
router.put('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { firstName, lastName, dob, phone, email, medicalHistory } = req.body;
    const patient = patientModel.update(db, req.params.id, { firstName, lastName, dob, phone, email, medicalHistory });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    auditLog.log(db, { userId: req.user.id, action: 'UPDATE', resourceType: 'patient', resourceId: patient.id });
    res.json({ data: patient });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update patient' });
  }
});

// DELETE /api/patients/:id
router.delete('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const existing = patientModel.getById(db, req.params.id);
    if (!existing) return res.status(404).json({ error: 'Patient not found' });
    patientModel.remove(db, req.params.id);
    auditLog.log(db, { userId: req.user.id, action: 'DELETE', resourceType: 'patient', resourceId: req.params.id });
    res.json({ data: { message: 'Patient deleted' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete patient' });
  }
});

module.exports = router;
