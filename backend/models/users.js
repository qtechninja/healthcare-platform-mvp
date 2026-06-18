function getAll(db) {
  return db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY name').all();
}

function getById(db, id) {
  return db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(id);
}

function getByEmail(db, email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function create(db, { name, email, passwordHash, role = 'provider' }) {
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name, email, passwordHash, role);
  return getById(db, result.lastInsertRowid);
}

function createSession(db, userId, token, expiresAt) {
  db.prepare(
    'INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)'
  ).run(userId, token, expiresAt);
}

function getSession(db, token) {
  return db.prepare(`
    SELECT s.token, s.expires_at, u.id as userId, u.name, u.email, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);
}

function deleteSession(db, token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function deleteExpiredSessions(db) {
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
}

module.exports = { getAll, getById, getByEmail, create, createSession, getSession, deleteSession, deleteExpiredSessions };
