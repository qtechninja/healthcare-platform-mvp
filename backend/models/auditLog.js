function log(db, { userId, action, resourceType, resourceId }) {
  db.prepare(`
    INSERT INTO audit_log (user_id, action, resource_type, resource_id)
    VALUES (?, ?, ?, ?)
  `).run(userId || null, action, resourceType, resourceId || null);
}

function getRecent(db, limit = 50) {
  return db.prepare(`
    SELECT al.id, al.action, al.resource_type, al.resource_id, al.timestamp,
           u.name AS user_name, u.email AS user_email
    FROM audit_log al
    LEFT JOIN users u ON u.id = al.user_id
    ORDER BY al.timestamp DESC
    LIMIT ?
  `).all(limit);
}

module.exports = { log, getRecent };
