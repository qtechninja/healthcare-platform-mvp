function withJoins(db, whereClause, params = []) {
  return db.prepare(`
    SELECT
      a.id, a.date, a.time, a.status, a.notes, a.created_at,
      a.patient_id, a.provider_id,
      p.first_name || ' ' || p.last_name AS patient_name,
      p.phone AS patient_phone,
      u.name AS provider_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN users u ON u.id = a.provider_id
    ${whereClause}
    ORDER BY a.date ASC, a.time ASC
  `).all(...params);
}

function getAll(db, { date, providerId, status } = {}) {
  const conditions = [];
  const params = [];
  if (date) { conditions.push('a.date = ?'); params.push(date); }
  if (providerId) { conditions.push('a.provider_id = ?'); params.push(providerId); }
  if (status) { conditions.push('a.status = ?'); params.push(status); }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  return withJoins(db, where, params);
}

function getByDateRange(db, startDate, endDate) {
  return withJoins(db, 'WHERE a.date >= ? AND a.date <= ?', [startDate, endDate]);
}

function getById(db, id) {
  return db.prepare(`
    SELECT
      a.id, a.date, a.time, a.status, a.notes, a.created_at,
      a.patient_id, a.provider_id,
      p.first_name || ' ' || p.last_name AS patient_name,
      p.phone AS patient_phone,
      u.name AS provider_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN users u ON u.id = a.provider_id
    WHERE a.id = ?
  `).get(id);
}

function create(db, { patientId, providerId, date, time, status = 'scheduled', notes }) {
  const result = db.prepare(`
    INSERT INTO appointments (patient_id, provider_id, date, time, status, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(patientId, providerId, date, time, status, notes || null);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, { patientId, providerId, date, time, status, notes }) {
  const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE appointments SET
      patient_id = ?,
      provider_id = ?,
      date = ?,
      time = ?,
      status = ?,
      notes = ?
    WHERE id = ?
  `).run(
    patientId ?? existing.patient_id,
    providerId ?? existing.provider_id,
    date ?? existing.date,
    time ?? existing.time,
    status ?? existing.status,
    notes !== undefined ? notes : existing.notes,
    id
  );
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
}

module.exports = { getAll, getByDateRange, getById, create, update, remove };
