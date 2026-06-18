const { encrypt, decrypt } = require('../utils/crypto');

function decryptPatient(patient) {
  if (!patient) return null;
  return {
    ...patient,
    medical_history: decrypt(patient.medical_history),
  };
}

function getAll(db) {
  const rows = db.prepare(`
    SELECT id, first_name, last_name, dob, phone, email, created_at
    FROM patients ORDER BY last_name, first_name
  `).all();
  return rows;
}

function getById(db, id) {
  const row = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
  return decryptPatient(row);
}

function search(db, query) {
  const q = `%${query}%`;
  return db.prepare(`
    SELECT id, first_name, last_name, dob, phone, email, created_at
    FROM patients
    WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ?
    ORDER BY last_name, first_name
  `).all(q, q, q, q);
}

function create(db, { firstName, lastName, dob, phone, email, medicalHistory }) {
  const encryptedHistory = medicalHistory ? encrypt(medicalHistory) : null;
  const result = db.prepare(`
    INSERT INTO patients (first_name, last_name, dob, phone, email, medical_history)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(firstName, lastName, dob, phone || null, email || null, encryptedHistory);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, { firstName, lastName, dob, phone, email, medicalHistory }) {
  const encryptedHistory = medicalHistory !== undefined ? (medicalHistory ? encrypt(medicalHistory) : null) : undefined;
  const existing = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
  if (!existing) return null;

  db.prepare(`
    UPDATE patients SET
      first_name = ?,
      last_name = ?,
      dob = ?,
      phone = ?,
      email = ?,
      medical_history = ?
    WHERE id = ?
  `).run(
    firstName ?? existing.first_name,
    lastName ?? existing.last_name,
    dob ?? existing.dob,
    phone !== undefined ? (phone || null) : existing.phone,
    email !== undefined ? (email || null) : existing.email,
    encryptedHistory !== undefined ? encryptedHistory : existing.medical_history,
    id
  );
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM patients WHERE id = ?').run(id);
}

module.exports = { getAll, getById, search, create, update, remove };
