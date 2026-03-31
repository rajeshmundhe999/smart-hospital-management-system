const express = require('express');
const { getDb } = require('../db/init');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /patients — admin or doctor can list all patients
router.get('/', authenticate, authorize('admin', 'doctor'), (req, res) => {
  try {
    const db = getDb();
    const { search } = req.query;

    let query = `
      SELECT 
        u.id, u.name, u.email, u.phone, u.gender, u.date_of_birth, u.address,
        u.is_active, u.created_at,
        (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = u.id) AS total_appointments,
        (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = u.id AND a.status = 'completed') AS completed_appointments,
        s.severity_score AS latest_severity_score,
        s.priority AS latest_priority
      FROM users u
      LEFT JOIN symptoms s ON s.patient_id = u.id AND s.id = (
        SELECT id FROM symptoms WHERE patient_id = u.id ORDER BY scored_at DESC LIMIT 1
      )
      WHERE u.role = 'patient'
    `;
    const params = [];

    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY u.created_at DESC';

    const patients = db.prepare(query).all(...params);
    res.json({ patients });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// GET /patients/:id — patient, doctor, or admin
router.get('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const patientId = req.params.id;

    // Authorization — patients can only view their own profile
    if (req.user.role === 'patient' && req.user.id !== parseInt(patientId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const patient = db.prepare(`
      SELECT id, name, email, phone, gender, date_of_birth, address, is_active, created_at
      FROM users WHERE id = ? AND role = 'patient'
    `).get(patientId);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Appointment history
    const appointments = db.prepare(`
      SELECT 
        a.*,
        d.name AS doctor_name,
        doc.specialization,
        s.severity_score, s.priority AS symptom_priority, s.description AS symptom_description,
        pr.diagnosis, pr.medications
      FROM appointments a
      LEFT JOIN users d ON a.doctor_id = d.id
      LEFT JOIN doctors doc ON doc.user_id = d.id
      LEFT JOIN symptoms s ON s.appointment_id = a.id
      LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
      WHERE a.patient_id = ?
      ORDER BY a.date DESC, a.time_slot DESC
    `).all(patientId);

    // Symptoms history
    const symptomsHistory = db.prepare(`
      SELECT s.*, a.date AS appointment_date, a.reason
      FROM symptoms s
      LEFT JOIN appointments a ON s.appointment_id = a.id
      WHERE s.patient_id = ?
      ORDER BY s.scored_at DESC
    `).all(patientId);

    // Prescriptions
    const prescriptions = db.prepare(`
      SELECT pr.*, d.name AS doctor_name, a.date AS appointment_date
      FROM prescriptions pr
      LEFT JOIN users d ON pr.doctor_id = d.id
      LEFT JOIN appointments a ON pr.appointment_id = a.id
      WHERE pr.patient_id = ?
      ORDER BY pr.created_at DESC
    `).all(patientId);

    res.json({ patient, appointments, symptomsHistory, prescriptions });
  } catch (error) {
    console.error('Get patient details error:', error);
    res.status(500).json({ error: 'Failed to fetch patient details' });
  }
});

// PUT /patients/:id — update patient profile
router.put('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const patientId = req.params.id;

    // Only the patient or admin can update
    if (req.user.role === 'patient' && req.user.id !== parseInt(patientId)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'doctor') {
      return res.status(403).json({ error: 'Doctors cannot edit patient profiles' });
    }

    const { name, phone, gender, date_of_birth, address } = req.body;

    db.prepare(`
      UPDATE users SET name = ?, phone = ?, gender = ?, date_of_birth = ?, address = ?
      WHERE id = ?
    `).run(
      name || null, phone || null, gender || null,
      date_of_birth || null, address || null, patientId
    );

    const updated = db.prepare(
      'SELECT id, name, email, phone, gender, date_of_birth, address FROM users WHERE id = ?'
    ).get(patientId);

    res.json({ message: 'Profile updated successfully', patient: updated });
  } catch (error) {
    console.error('Update patient error:', error);
    res.status(500).json({ error: 'Failed to update patient profile' });
  }
});

// POST /patients/:id/prescription — doctor adds prescription
router.post('/:id/prescription', authenticate, authorize('doctor'), (req, res) => {
  try {
    const db = getDb();
    const { appointment_id, diagnosis, medications, notes } = req.body;

    if (!appointment_id) {
      return res.status(400).json({ error: 'appointment_id is required' });
    }

    const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(appointment_id);
    if (!appointment || appointment.doctor_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only prescribe for your own appointments' });
    }

    // Check if prescription already exists
    const existing = db.prepare('SELECT id FROM prescriptions WHERE appointment_id = ?').get(appointment_id);
    if (existing) {
      db.prepare(`
        UPDATE prescriptions SET diagnosis = ?, medications = ?, notes = ?
        WHERE appointment_id = ?
      `).run(diagnosis || null, medications || null, notes || null, appointment_id);
    } else {
      db.prepare(`
        INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, diagnosis, medications, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(appointment_id, req.user.id, appointment.patient_id, diagnosis || null, medications || null, notes || null);
    }

    // Mark appointment as completed
    db.prepare("UPDATE appointments SET status = 'completed' WHERE id = ?").run(appointment_id);

    res.json({ message: 'Prescription saved and appointment marked as completed' });
  } catch (error) {
    console.error('Add prescription error:', error);
    res.status(500).json({ error: 'Failed to add prescription' });
  }
});

module.exports = router;
