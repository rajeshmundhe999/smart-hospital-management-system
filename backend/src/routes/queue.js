const express = require('express');
const { getDb } = require('../db/init');
const { authenticate, authorize } = require('../middleware/auth');
const { sortQueue } = require('../services/queueService');

const router = express.Router();

// GET /queue — get smart-sorted queue
router.get('/', authenticate, (req, res) => {
  try {
    const db = getDb();
    const { doctor_id } = req.query;

    let query = `
      SELECT 
        q.*,
        p.name AS patient_name, p.phone AS patient_phone, p.gender AS patient_gender,
        a.reason, a.date, a.time_slot,
        d.name AS doctor_name,
        doc.specialization
      FROM queue q
      LEFT JOIN users p ON q.patient_id = p.id
      LEFT JOIN appointments a ON q.appointment_id = a.id
      LEFT JOIN users d ON q.doctor_id = d.id
      LEFT JOIN doctors doc ON doc.user_id = d.id
      WHERE 1=1
    `;
    const params = [];

    // Doctors see only their queue
    if (req.user.role === 'doctor') {
      query += ' AND q.doctor_id = ?';
      params.push(req.user.id);
    } else if (doctor_id) {
      query += ' AND q.doctor_id = ?';
      params.push(doctor_id);
    }

    // Patients see only their own entries
    if (req.user.role === 'patient') {
      query += ' AND q.patient_id = ?';
      params.push(req.user.id);
    }

    const rawQueue = db.prepare(query).all(...params);
    const sortedQueue = sortQueue(rawQueue);

    // Add position numbers (only for waiting entries)
    let position = 1;
    const queueWithPositions = sortedQueue.map((entry) => ({
      ...entry,
      queue_position: entry.status === 'waiting' ? position++ : null,
    }));

    res.json({ queue: queueWithPositions, total: sortedQueue.length });
  } catch (error) {
    console.error('Get queue error:', error);
    res.status(500).json({ error: 'Failed to fetch queue' });
  }
});

// POST /queue/join — patient joins queue
router.post('/join', authenticate, authorize('patient'), (req, res) => {
  try {
    const db = getDb();
    const { appointment_id } = req.body;

    if (!appointment_id) {
      return res.status(400).json({ error: 'appointment_id is required' });
    }

    const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(appointment_id);
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (Number(appointment.patient_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'This is not your appointment' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ error: 'Cannot join queue for a cancelled appointment' });
    }

    // Check if already in queue
    const existingEntry = db.prepare(
      "SELECT id FROM queue WHERE appointment_id = ? AND status != 'done'"
    ).get(appointment_id);

    if (existingEntry) {
      return res.status(409).json({ error: 'Already in queue for this appointment' });
    }

    // Get latest symptom score
    const latestSymptom = db.prepare(`
      SELECT severity_score, priority FROM symptoms 
      WHERE appointment_id = ? 
      ORDER BY scored_at DESC LIMIT 1
    `).get(appointment_id);

    const severity_score = latestSymptom?.severity_score || 0;
    const priority = latestSymptom?.priority || 'low';

    const result = db.prepare(`
      INSERT INTO queue (appointment_id, patient_id, doctor_id, severity_score, priority, status, arrived_at)
      VALUES (?, ?, ?, ?, ?, 'waiting', datetime('now'))
    `).run(appointment_id, req.user.id, appointment.doctor_id, severity_score, priority);

    // Update appointment status to in-progress if doctor is available
    db.prepare("UPDATE appointments SET status = 'scheduled' WHERE id = ?").run(appointment_id);

    const queueEntry = db.prepare('SELECT * FROM queue WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Successfully joined the queue',
      queueEntry,
      severity_score,
      priority,
    });
  } catch (error) {
    console.error('Join queue error:', error);
    res.status(500).json({ error: 'Failed to join queue' });
  }
});

// PUT /queue/:id/next — doctor calls next patient (in-progress → done, next waiting → in-progress)
router.put('/:id/next', authenticate, authorize('doctor', 'admin'), (req, res) => {
  try {
    const db = getDb();
    const queueId = req.params.id;

    const currentEntry = db.prepare('SELECT * FROM queue WHERE id = ?').get(queueId);
    if (!currentEntry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    if (req.user.role === 'doctor' && currentEntry.doctor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Mark current as done
    db.prepare("UPDATE queue SET status = 'done' WHERE id = ?").run(queueId);
    db.prepare("UPDATE appointments SET status = 'in-progress' WHERE id = ?").run(
      currentEntry.appointment_id
    );

    // Get next waiting patient for this doctor (will be sorted by smart queue logic)
    const allWaiting = db.prepare(`
      SELECT * FROM queue 
      WHERE doctor_id = ? AND status = 'waiting'
      ORDER BY arrived_at ASC
    `).all(currentEntry.doctor_id);

    const sorted = sortQueue(allWaiting);
    const next = sorted[0] || null;

    if (next) {
      db.prepare("UPDATE queue SET status = 'in-progress' WHERE id = ?").run(next.id);
    }

    res.json({
      message: 'Queue advanced successfully',
      nextPatient: next,
    });
  } catch (error) {
    console.error('Advance queue error:', error);
    res.status(500).json({ error: 'Failed to advance queue' });
  }
});

// PUT /queue/:id/call — doctor marks a specific patient as "in-progress"
router.put('/:id/call', authenticate, authorize('doctor'), (req, res) => {
  try {
    const db = getDb();
    const queueId = req.params.id;

    const entry = db.prepare('SELECT * FROM queue WHERE id = ?').get(queueId);
    if (!entry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    if (entry.doctor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.prepare("UPDATE queue SET status = 'in-progress' WHERE id = ?").run(queueId);
    db.prepare("UPDATE appointments SET status = 'in-progress' WHERE id = ?").run(entry.appointment_id);

    res.json({ message: 'Patient called successfully' });
  } catch (error) {
    console.error('Call patient error:', error);
    res.status(500).json({ error: 'Failed to call patient' });
  }
});

// DELETE /queue/:id — remove from queue
router.delete('/:id', authenticate, (req, res) => {
  try {
    const db = getDb();
    const entry = db.prepare('SELECT * FROM queue WHERE id = ?').get(req.params.id);

    if (!entry) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    if (req.user.role === 'patient' && entry.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.prepare('DELETE FROM queue WHERE id = ?').run(req.params.id);
    res.json({ message: 'Removed from queue' });
  } catch (error) {
    console.error('Delete queue error:', error);
    res.status(500).json({ error: 'Failed to remove from queue' });
  }
});

module.exports = router;
