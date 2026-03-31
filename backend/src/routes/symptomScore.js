const express = require('express');
const { getDb } = require('../db/init');
const { authenticate } = require('../middleware/auth');
const { scoreSymptomsWithAI } = require('../services/aiService');

const router = express.Router();

// POST /symptom-score — score symptoms using AI (with fallback)
router.post('/', authenticate, async (req, res) => {
  try {
    const { symptoms, appointment_id } = req.body;

    if (!symptoms || symptoms.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a meaningful symptom description (at least 5 characters)' });
    }

    // Score with AI (or fallback)
    const result = await scoreSymptomsWithAI(symptoms.trim());

    const db = getDb();
    const patient_id = req.user.id;

    // If appointment_id provided, save to symptoms table
    let symptomRecord = null;
    if (appointment_id) {
      const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(appointment_id);
      if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      if (req.user.role === 'patient' && appointment.patient_id !== patient_id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Delete old symptom record for this appointment if exists
      db.prepare('DELETE FROM symptoms WHERE appointment_id = ?').run(appointment_id);

      const insertResult = db.prepare(`
        INSERT INTO symptoms (appointment_id, patient_id, description, severity_score, priority, ai_reasoning, scored_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `).run(
        appointment_id,
        appointment.patient_id,
        symptoms.trim(),
        result.score,
        result.priority,
        result.reasoning,
      );

      symptomRecord = db.prepare('SELECT * FROM symptoms WHERE id = ?').get(insertResult.lastInsertRowid);

      // Update queue entry if patient is in queue
      db.prepare(`
        UPDATE queue SET severity_score = ?, priority = ?
        WHERE appointment_id = ? AND status = 'waiting'
      `).run(result.score, result.priority, appointment_id);
    }

    res.json({
      score: result.score,
      priority: result.priority,
      reasoning: result.reasoning,
      source: result.source,
      symptomRecord,
      notification: getPriorityMessage(result.priority, result.score),
    });
  } catch (error) {
    console.error('Symptom score error:', error);
    res.status(500).json({ error: 'Failed to score symptoms' });
  }
});

// GET /symptom-score/:appointmentId — get stored score for an appointment
router.get('/:appointmentId', authenticate, (req, res) => {
  try {
    const db = getDb();
    const symptom = db.prepare(`
      SELECT * FROM symptoms WHERE appointment_id = ? ORDER BY scored_at DESC LIMIT 1
    `).get(req.params.appointmentId);

    if (!symptom) {
      return res.status(404).json({ error: 'No symptom record found for this appointment' });
    }

    res.json({ symptom });
  } catch (error) {
    console.error('Get symptom score error:', error);
    res.status(500).json({ error: 'Failed to fetch symptom score' });
  }
});

function getPriorityMessage(priority, score) {
  const messages = {
    high: `🚨 HIGH PRIORITY (Score: ${score}/100) — Your symptoms indicate urgency. You will be prioritized in the queue. Please wait for immediate attention.`,
    medium: `⚠️ MEDIUM PRIORITY (Score: ${score}/100) — Your symptoms require attention today. You are in the queue and will be seen soon.`,
    low: `✅ LOW PRIORITY (Score: ${score}/100) — Your symptoms appear non-urgent. You are in the queue and will be seen in order.`,
  };
  return messages[priority] || messages.low;
}

module.exports = router;
