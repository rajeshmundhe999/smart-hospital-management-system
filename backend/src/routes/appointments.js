const express = require('express');
const { getDb } = require('../db/init');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /appointments — role-filtered
router.get('/', authenticate, (req, res) => {
  try {
    const db = getDb();
    const { role, id } = req.user;
    const { status, date } = req.query;

    let query = `
      SELECT 
        a.*,
        p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone,
        d.name AS doctor_name, d.email AS doctor_email,
        doc.specialization,
        s.severity_score, s.priority AS symptom_priority
      FROM appointments a
      LEFT JOIN users p ON a.patient_id = p.id
      LEFT JOIN users d ON a.doctor_id = d.id
      LEFT JOIN doctors doc ON doc.user_id = d.id
      LEFT JOIN symptoms s ON s.appointment_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (role === 'patient') {
      query += ' AND a.patient_id = ?';
      params.push(id);
    } else if (role === 'doctor') {
      query += ' AND a.doctor_id = ?';
      params.push(id);
    }
    // admin sees all

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND a.date = ?';
      params.push(date);
    }

    query += ' ORDER BY a.date ASC, a.time_slot ASC';

    const appointments = db.prepare(query).all(...params);
    res.json({ appointments });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// GET /appointments/:id
router.get('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const appointment = db.prepare(`
      SELECT 
        a.*,
        p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone,
        p.date_of_birth AS patient_dob, p.gender AS patient_gender,
        d.name AS doctor_name,
        doc.specialization,
        s.description AS symptom_description,
        s.severity_score, s.priority AS symptom_priority, s.ai_reasoning,
        pr.diagnosis, pr.medications, pr.notes AS prescription_notes
      FROM appointments a
      LEFT JOIN users p ON a.patient_id = p.id
      LEFT JOIN users d ON a.doctor_id = d.id
      LEFT JOIN doctors doc ON doc.user_id = d.id
      LEFT JOIN symptoms s ON s.appointment_id = a.id
      LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
      WHERE a.id = ?
    `).get(req.params.id);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Authorization check
    if (
      req.user.role === 'patient' && appointment.patient_id !== req.user.id ||
      req.user.role === 'doctor' && appointment.doctor_id !== req.user.id
    ) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ appointment });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Failed to fetch appointment' });
  }
});

// POST /appointments — book new appointment
router.post('/', authenticate, authorize('patient', 'admin'), (req, res) => {
  try {
    const { doctor_id, date, time_slot, reason } = req.body;
    const patient_id = req.user.role === 'admin' ? req.body.patient_id : req.user.id;

    if (!doctor_id || !date || !time_slot) {
      return res.status(400).json({ error: 'doctor_id, date, and time_slot are required' });
    }

    const db = getDb();

    // Check doctor exists and is available
    const doctor = db.prepare(`
      SELECT d.*, u.name FROM doctors d 
      JOIN users u ON d.user_id = u.id 
      WHERE d.user_id = ? AND d.is_available = 1
    `).get(doctor_id);

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found or unavailable' });
    }

    // Check for time slot conflict
    const conflict = db.prepare(`
      SELECT id FROM appointments 
      WHERE doctor_id = ? AND date = ? AND time_slot = ? AND status != 'cancelled'
    `).get(doctor_id, date, time_slot);

    if (conflict) {
      return res.status(409).json({ error: 'This time slot is already booked' });
    }

    const result = db.prepare(`
      INSERT INTO appointments (patient_id, doctor_id, date, time_slot, status, reason)
      VALUES (?, ?, ?, ?, 'scheduled', ?)
    `).run(patient_id, doctor_id, date, time_slot, reason || null);

    const appointment = db.prepare(`
      SELECT a.*, p.name AS patient_name, d.name AS doctor_name, doc.specialization
      FROM appointments a
      LEFT JOIN users p ON a.patient_id = p.id
      LEFT JOIN users d ON a.doctor_id = d.id
      LEFT JOIN doctors doc ON doc.user_id = d.id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Appointment booked successfully',
      appointment,
    });
  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

// PUT /appointments/:id — update (reschedule/cancel/status)
router.put('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const { id } = req.params;
    const { status, date, time_slot, reason, notes } = req.body;

    const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Authorization
    if (req.user.role === 'patient' && appointment.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'doctor' && appointment.doctor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updates = {
      status: status || appointment.status,
      date: date || appointment.date,
      time_slot: time_slot || appointment.time_slot,
      reason: reason !== undefined ? reason : appointment.reason,
      notes: notes !== undefined ? notes : appointment.notes,
    };

    db.prepare(`
      UPDATE appointments 
      SET status = ?, date = ?, time_slot = ?, reason = ?, notes = ?
      WHERE id = ?
    `).run(updates.status, updates.date, updates.time_slot, updates.reason, updates.notes, id);

    const updated = db.prepare(`
      SELECT a.*, p.name AS patient_name, d.name AS doctor_name
      FROM appointments a
      LEFT JOIN users p ON a.patient_id = p.id
      LEFT JOIN users d ON a.doctor_id = d.id
      WHERE a.id = ?
    `).get(id);

    res.json({ message: 'Appointment updated', appointment: updated });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

// DELETE /appointments/:id — cancel
router.delete('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (req.user.role === 'patient' && appointment.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(req.params.id);
    db.prepare("UPDATE queue SET status = 'done' WHERE appointment_id = ?").run(req.params.id);

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

module.exports = router;
