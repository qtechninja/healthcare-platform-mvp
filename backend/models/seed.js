const { hashPassword, encrypt } = require('../utils/crypto');

function seedDatabase(db) {
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get();
  if (userCount.cnt > 0) return;

  // Seed users
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)
  `);

  const users = [
    { name: 'Admin User', email: 'admin@clinic.com', password: 'Admin123!', role: 'admin' },
    { name: 'Dr. Sarah Chen', email: 'sarah.chen@clinic.com', password: 'Provider123!', role: 'provider' },
    { name: 'Dr. Marcus Webb', email: 'marcus.webb@clinic.com', password: 'Provider123!', role: 'provider' },
    { name: 'Dr. Priya Patel', email: 'priya.patel@clinic.com', password: 'Provider123!', role: 'provider' },
  ];

  const userIds = [];
  for (const u of users) {
    const result = insertUser.run(u.name, u.email, hashPassword(u.password), u.role);
    userIds.push(result.lastInsertRowid);
  }

  // Seed patients
  const insertPatient = db.prepare(`
    INSERT INTO patients (first_name, last_name, dob, phone, email, medical_history)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const patients = [
    {
      first_name: 'James', last_name: 'Morrison', dob: '1975-03-12',
      phone: '(555) 201-3847', email: 'j.morrison@email.com',
      medical_history: 'Hypertension, Type 2 Diabetes. Currently on Metformin 500mg and Lisinopril 10mg. Annual HbA1c monitoring required.',
    },
    {
      first_name: 'Linda', last_name: 'Hartwell', dob: '1982-07-29',
      phone: '(555) 384-2910', email: 'linda.hartwell@email.com',
      medical_history: 'Seasonal allergies. Prescribed cetirizine as needed. No known drug allergies.',
    },
    {
      first_name: 'Robert', last_name: 'Nguyen', dob: '1968-11-05',
      phone: '(555) 472-6631', email: 'r.nguyen@email.com',
      medical_history: 'Coronary artery disease. Post-CABG 2019. On aspirin 81mg, atorvastatin 40mg, metoprolol 25mg.',
    },
    {
      first_name: 'Patricia', last_name: 'Gomez', dob: '1990-02-18',
      phone: '(555) 519-8823', email: 'patricia.g@email.com',
      medical_history: 'Asthma (mild persistent). Using albuterol inhaler PRN and fluticasone daily inhaler.',
    },
    {
      first_name: 'David', last_name: 'Kim', dob: '1955-09-30',
      phone: '(555) 637-4512', email: 'david.kim@email.com',
      medical_history: 'Osteoarthritis of the right knee. Hypothyroidism on levothyroxine 75mcg. Vitamin D deficiency.',
    },
    {
      first_name: 'Susan', last_name: 'Fletcher', dob: '1978-04-22',
      phone: '(555) 782-3394', email: 'susan.fletcher@email.com',
      medical_history: 'Migraine disorder. On topiramate 50mg prophylaxis. Sumatriptan 50mg for acute attacks.',
    },
    {
      first_name: 'Michael', last_name: 'Torres', dob: '1963-08-14',
      phone: '(555) 843-7765', email: 'm.torres@email.com',
      medical_history: 'GERD. On omeprazole 20mg daily. Lifestyle modifications advised. Colonoscopy scheduled 2027.',
    },
    {
      first_name: 'Jennifer', last_name: 'Walsh', dob: '1995-12-03',
      phone: '(555) 921-4480', email: 'jen.walsh@email.com',
      medical_history: 'No chronic conditions. Annual physical patient. Immunizations up to date. Family history of breast cancer.',
    },
    {
      first_name: 'Charles', last_name: 'Bishop', dob: '1947-06-17',
      phone: '(555) 103-5527', email: 'charles.bishop@email.com',
      medical_history: 'Atrial fibrillation on warfarin. CKD Stage 2. Regular INR monitoring every 4 weeks.',
    },
    {
      first_name: 'Maria', last_name: 'Santos', dob: '1986-01-08',
      phone: '(555) 248-9934', email: 'maria.santos@email.com',
      medical_history: 'Anxiety disorder. On sertraline 50mg. Referred to behavioral health. No other chronic conditions.',
    },
    {
      first_name: 'Thomas', last_name: 'Brennan', dob: '1972-10-25',
      phone: '(555) 367-1122', email: 't.brennan@email.com',
      medical_history: 'Hyperlipidemia. Rosuvastatin 20mg. Diet modification counseled. Lipid panel every 6 months.',
    },
    {
      first_name: 'Angela', last_name: 'Pierce', dob: '2001-05-11',
      phone: '(555) 493-7788', email: 'angela.pierce@email.com',
      medical_history: 'Acne vulgaris. On topical tretinoin and oral doxycycline 100mg for 3 months. Follow-up in 8 weeks.',
    },
  ];

  const patientIds = [];
  for (const p of patients) {
    const encryptedHistory = encrypt(p.medical_history);
    const result = insertPatient.run(p.first_name, p.last_name, p.dob, p.phone, p.email, encryptedHistory);
    patientIds.push(result.lastInsertRowid);
  }

  // Seed appointments
  const insertAppt = db.prepare(`
    INSERT INTO appointments (patient_id, provider_id, date, time, status, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // providerIds: userIds[1]=Dr.Chen, userIds[2]=Dr.Webb, userIds[3]=Dr.Patel
  const providerIds = [userIds[1], userIds[2], userIds[3]];
  const appointments = [
    // Past completed
    { patientId: patientIds[0], providerId: providerIds[0], date: '2026-06-10', time: '09:00', status: 'completed', notes: 'Routine diabetes follow-up. HbA1c 7.2%, improved from last visit.' },
    { patientId: patientIds[2], providerId: providerIds[1], date: '2026-06-11', time: '10:30', status: 'completed', notes: 'Post-cardiac checkup. EKG normal. BP 128/82.' },
    { patientId: patientIds[5], providerId: providerIds[0], date: '2026-06-12', time: '14:00', status: 'completed', notes: 'Migraine management review. Topiramate dose adjusted.' },
    { patientId: patientIds[8], providerId: providerIds[2], date: '2026-06-13', time: '11:00', status: 'completed', notes: 'INR check: 2.4 (therapeutic). Warfarin dose maintained.' },
    { patientId: patientIds[1], providerId: providerIds[0], date: '2026-06-15', time: '09:30', status: 'completed', notes: 'Allergy consultation. Updated prescription.' },
    { patientId: patientIds[6], providerId: providerIds[1], date: '2026-06-16', time: '15:00', status: 'cancelled', notes: 'Patient cancelled. Rescheduled for next week.' },
    { patientId: patientIds[9], providerId: providerIds[2], date: '2026-06-17', time: '10:00', status: 'completed', notes: 'Anxiety follow-up. Patient reports improvement on sertraline.' },
    { patientId: patientIds[4], providerId: providerIds[0], date: '2026-06-18', time: '13:30', status: 'completed', notes: 'Thyroid function tests reviewed. TSH within normal range.' },
    // Today 2026-06-19
    { patientId: patientIds[3], providerId: providerIds[0], date: '2026-06-19', time: '09:00', status: 'scheduled', notes: 'Asthma control check. Peak flow diary review.' },
    { patientId: patientIds[7], providerId: providerIds[1], date: '2026-06-19', time: '10:00', status: 'scheduled', notes: 'Annual physical exam.' },
    { patientId: patientIds[10], providerId: providerIds[2], date: '2026-06-19', time: '11:00', status: 'scheduled', notes: 'Lipid panel results discussion.' },
    { patientId: patientIds[11], providerId: providerIds[0], date: '2026-06-19', time: '14:00', status: 'scheduled', notes: 'Acne treatment follow-up at 4 weeks.' },
    { patientId: patientIds[0], providerId: providerIds[1], date: '2026-06-19', time: '15:30', status: 'scheduled', notes: 'Blood pressure monitoring check.' },
    // Upcoming
    { patientId: patientIds[5], providerId: providerIds[2], date: '2026-06-20', time: '09:30', status: 'scheduled', notes: 'Migraine diary review.' },
    { patientId: patientIds[2], providerId: providerIds[0], date: '2026-06-20', time: '11:00', status: 'scheduled', notes: 'Cardiac medication review.' },
    { patientId: patientIds[1], providerId: providerIds[1], date: '2026-06-23', time: '09:00', status: 'scheduled', notes: 'Allergy season management.' },
    { patientId: patientIds[8], providerId: providerIds[2], date: '2026-06-23', time: '10:30', status: 'scheduled', notes: 'Monthly INR monitoring.' },
    { patientId: patientIds[6], providerId: providerIds[1], date: '2026-06-24', time: '14:00', status: 'scheduled', notes: 'GERD follow-up. Rescheduled from 06-16.' },
    { patientId: patientIds[4], providerId: providerIds[0], date: '2026-06-26', time: '10:00', status: 'scheduled', notes: 'Vitamin D level recheck.' },
    { patientId: patientIds[9], providerId: providerIds[2], date: '2026-06-30', time: '11:00', status: 'scheduled', notes: 'Mental health check-in.' },
  ];

  for (const a of appointments) {
    insertAppt.run(a.patientId, a.providerId, a.date, a.time, a.status, a.notes);
  }

  // Seed some audit log entries
  const insertAudit = db.prepare(`
    INSERT INTO audit_log (user_id, action, resource_type, resource_id) VALUES (?, ?, ?, ?)
  `);
  insertAudit.run(userIds[1], 'VIEW', 'patient', patientIds[0]);
  insertAudit.run(userIds[2], 'VIEW', 'patient', patientIds[2]);
  insertAudit.run(userIds[1], 'UPDATE', 'appointment', 1);
  insertAudit.run(userIds[0], 'CREATE', 'patient', patientIds[11]);

  console.log('Database seeded with sample data');
}

module.exports = { seedDatabase };
