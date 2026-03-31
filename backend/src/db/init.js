const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../database.sqlite');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('patient', 'doctor', 'admin')),
      phone TEXT,
      date_of_birth TEXT,
      gender TEXT,
      address TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      specialization TEXT NOT NULL,
      max_patients_per_day INTEGER DEFAULT 20,
      is_available INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      status TEXT DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'completed', 'cancelled', 'in-progress')),
      reason TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS symptoms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER REFERENCES appointments(id),
      patient_id INTEGER NOT NULL REFERENCES users(id),
      description TEXT NOT NULL,
      severity_score INTEGER NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
      ai_reasoning TEXT,
      scored_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL REFERENCES appointments(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      patient_id INTEGER NOT NULL REFERENCES users(id),
      diagnosis TEXT,
      medications TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL REFERENCES appointments(id),
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES users(id),
      severity_score INTEGER DEFAULT 0,
      priority TEXT DEFAULT 'low',
      status TEXT DEFAULT 'waiting' CHECK(status IN ('waiting', 'in-progress', 'done')),
      arrived_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Check if seed data already exists
  const adminExists = database
    .prepare("SELECT id FROM users WHERE email = 'admin@hospital.com'")
    .get();

  if (!adminExists) {
    seedDatabase(database);
    console.log('✅ Database initialized and seeded with sample data');
  } else {
    console.log('✅ Database already initialized');
  }
}

function seedDatabase(database) {
  const saltRounds = 10;

  const insertUser = database.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, gender, date_of_birth, address)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const adminHash = bcrypt.hashSync('admin123', saltRounds);
  const doctorHash = bcrypt.hashSync('doctor123', saltRounds);
  const patientHash = bcrypt.hashSync('patient123', saltRounds);

  // Admin
  insertUser.run(
    'System Admin', 'admin@hospital.com', adminHash, 'admin',
    '+1-555-0100', 'Male', '1980-01-15', '123 Hospital St, Medical City'
  );

  // Doctors
  const dr1 = insertUser.run(
    'Dr. John Smith', 'dr.smith@hospital.com', doctorHash, 'doctor',
    '+1-555-0101', 'Male', '1975-03-22', '456 Doctor Ave, Medical City'
  );
  const dr2 = insertUser.run(
    'Dr. Sarah Jones', 'dr.jones@hospital.com', doctorHash, 'doctor',
    '+1-555-0102', 'Female', '1980-07-14', '789 Physician Blvd, Medical City'
  );

  // Patients
  const p1 = insertUser.run(
    'Alice Johnson', 'alice@example.com', patientHash, 'patient',
    '+1-555-0201', 'Female', '1990-05-10', '10 Patient Lane, Wellness Town'
  );
  const p2 = insertUser.run(
    'Bob Williams', 'bob@example.com', patientHash, 'patient',
    '+1-555-0202', 'Male', '1985-11-25', '20 Recovery Road, Wellness Town'
  );
  const p3 = insertUser.run(
    'Carol Davis', 'carol@example.com', patientHash, 'patient',
    '+1-555-0203', 'Female', '1995-08-30', '30 Health Street, Wellness Town'
  );

  // Doctor records
  const insertDoctor = database.prepare(`
    INSERT INTO doctors (user_id, specialization, max_patients_per_day, is_available)
    VALUES (?, ?, ?, ?)
  `);
  insertDoctor.run(dr1.lastInsertRowid, 'Cardiology', 20, 1);
  insertDoctor.run(dr2.lastInsertRowid, 'General Medicine', 25, 1);

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  const insertAppointment = database.prepare(`
    INSERT INTO appointments (patient_id, doctor_id, date, time_slot, status, reason, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const apt1 = insertAppointment.run(
    p1.lastInsertRowid, dr1.lastInsertRowid, today, '09:00 AM',
    'scheduled', 'Chest pain and shortness of breath',
    new Date(Date.now() - 3600000).toISOString()
  );
  const apt2 = insertAppointment.run(
    p2.lastInsertRowid, dr1.lastInsertRowid, today, '10:00 AM',
    'in-progress', 'Regular annual checkup',
    new Date(Date.now() - 7200000).toISOString()
  );
  const apt3 = insertAppointment.run(
    p3.lastInsertRowid, dr2.lastInsertRowid, today, '11:00 AM',
    'scheduled', 'Fever and cough for 3 days',
    new Date(Date.now() - 1800000).toISOString()
  );
  insertAppointment.run(
    p1.lastInsertRowid, dr2.lastInsertRowid, tomorrow, '02:00 PM',
    'scheduled', 'Follow-up consultation',
    new Date(Date.now() - 86400000).toISOString()
  );
  const apt5 = insertAppointment.run(
    p2.lastInsertRowid, dr2.lastInsertRowid, yesterday, '03:00 PM',
    'completed', 'Headache and dizziness',
    new Date(Date.now() - 172800000).toISOString()
  );

  // Symptoms
  const insertSymptom = database.prepare(`
    INSERT INTO symptoms (appointment_id, patient_id, description, severity_score, priority, ai_reasoning, scored_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertSymptom.run(
    apt1.lastInsertRowid, p1.lastInsertRowid,
    'Severe chest pain radiating to my left arm, difficulty breathing, sweating profusely',
    87, 'high',
    'Chest pain radiating to arm with breathing difficulty — classic cardiac symptom pattern requiring immediate evaluation.',
    new Date(Date.now() - 3000000).toISOString()
  );
  insertSymptom.run(
    apt2.lastInsertRowid, p2.lastInsertRowid,
    'General health checkup, feeling slightly tired lately, no specific complaints',
    22, 'low',
    'Routine checkup with mild fatigue — no urgent symptoms reported.',
    new Date(Date.now() - 6000000).toISOString()
  );
  insertSymptom.run(
    apt3.lastInsertRowid, p3.lastInsertRowid,
    'High fever 102°F for 3 days, persistent cough, body aches, sore throat',
    58, 'medium',
    'Sustained high fever with respiratory symptoms suggests possible infection requiring prompt medical attention.',
    new Date(Date.now() - 1200000).toISOString()
  );

  // Queue entries
  const insertQueue = database.prepare(`
    INSERT INTO queue (appointment_id, patient_id, doctor_id, severity_score, priority, status, arrived_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertQueue.run(
    apt1.lastInsertRowid, p1.lastInsertRowid, dr1.lastInsertRowid,
    87, 'high', 'waiting', new Date(Date.now() - 3000000).toISOString()
  );
  insertQueue.run(
    apt2.lastInsertRowid, p2.lastInsertRowid, dr1.lastInsertRowid,
    22, 'low', 'in-progress', new Date(Date.now() - 6000000).toISOString()
  );
  insertQueue.run(
    apt3.lastInsertRowid, p3.lastInsertRowid, dr2.lastInsertRowid,
    58, 'medium', 'waiting', new Date(Date.now() - 1200000).toISOString()
  );

  // Prescription for completed appointment
  database.prepare(`
    INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, diagnosis, medications, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    apt5.lastInsertRowid, dr2.lastInsertRowid, p2.lastInsertRowid,
    'Tension headache with mild vertigo',
    'Ibuprofen 400mg (3x daily for 5 days)\nBetahistine 16mg (2x daily for 2 weeks)',
    'Rest adequately, avoid prolonged screen time, stay well hydrated. Follow up if symptoms persist after 1 week.'
  );

  console.log('🌱 Seed data inserted successfully');
}

module.exports = { getDb, initializeDatabase };
