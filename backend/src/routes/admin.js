const express = require('express');
const { getDb } = require('../db/init');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /admin/stats — dashboard statistics
router.get('/stats', authenticate, authorize('admin'), (req, res) => {
  try {
    const db = getDb();

    const stats = {
      totalUsers: db.prepare("SELECT COUNT(*) as count FROM users WHERE is_active = 1").get().count,
      totalPatients: db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'patient' AND is_active = 1").get().count,
      totalDoctors: db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'doctor' AND is_active = 1").get().count,
      totalAppointments: db.prepare("SELECT COUNT(*) as count FROM appointments").get().count,
      appointmentsToday: db.prepare("SELECT COUNT(*) as count FROM appointments WHERE date = date('now')").get().count,
      completedAppointments: db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'completed'").get().count,
      cancelledAppointments: db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'cancelled'").get().count,
      scheduledAppointments: db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'scheduled'").get().count,
      queueSize: db.prepare("SELECT COUNT(*) as count FROM queue WHERE status = 'waiting'").get().count,
      highPriorityQueue: db.prepare("SELECT COUNT(*) as count FROM queue WHERE priority = 'high' AND status = 'waiting'").get().count,
      avgSeverityScore: db.prepare("SELECT AVG(severity_score) as avg FROM symptoms").get().avg || 0,
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET /admin/users — all users with optional role filter
router.get('/users', authenticate, authorize('admin'), (req, res) => {
  try {
    const db = getDb();
    const { role, search } = req.query;

    let query = `
      SELECT 
        u.id, u.name, u.email, u.role, u.phone, u.gender, u.is_active, u.created_at,
        d.specialization, d.is_available
      FROM users u
      LEFT JOIN doctors d ON d.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (role) {
      query += ' AND u.role = ?';
      params.push(role);
    }

    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s);
    }

    query += ' ORDER BY u.created_at DESC';

    const users = db.prepare(query).all(...params);
    res.json({ users });
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// PUT /admin/users/:id/toggle — activate/deactivate user
router.put('/users/:id/toggle', authenticate, authorize('admin'), (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Cannot deactivate admin accounts' });
    }

    const newStatus = user.is_active ? 0 : 1;
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(newStatus, req.params.id);

    res.json({
      message: `User ${newStatus ? 'activated' : 'deactivated'} successfully`,
      is_active: newStatus,
    });
  } catch (error) {
    console.error('Toggle user error:', error);
    res.status(500).json({ error: 'Failed to toggle user status' });
  }
});

// PUT /admin/doctors/:userId/availability — toggle doctor availability
router.put('/doctors/:userId/availability', authenticate, authorize('admin'), (req, res) => {
  try {
    const db = getDb();
    const doctor = db.prepare('SELECT * FROM doctors WHERE user_id = ?').get(req.params.userId);

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    const newAvailability = doctor.is_available ? 0 : 1;
    db.prepare('UPDATE doctors SET is_available = ? WHERE user_id = ?').run(
      newAvailability, req.params.userId
    );

    res.json({
      message: `Doctor availability set to ${newAvailability ? 'available' : 'unavailable'}`,
      is_available: newAvailability,
    });
  } catch (error) {
    console.error('Toggle doctor availability error:', error);
    res.status(500).json({ error: 'Failed to update doctor availability' });
  }
});

// GET /admin/reports — appointment reports data
router.get('/reports', authenticate, authorize('admin'), (req, res) => {
  try {
    const db = getDb();

    const appointmentsByStatus = db.prepare(`
      SELECT status, COUNT(*) as count FROM appointments GROUP BY status
    `).all();

    const appointmentsByDoctor = db.prepare(`
      SELECT u.name AS doctor_name, doc.specialization,
        COUNT(a.id) AS total,
        SUM(CASE WHEN a.status = 'completed' THEN 1 ELSE 0 END) AS completed
      FROM appointments a
      JOIN users u ON a.doctor_id = u.id
      JOIN doctors doc ON doc.user_id = u.id
      GROUP BY a.doctor_id
      ORDER BY total DESC
    `).all();

    const priorityDistribution = db.prepare(`
      SELECT priority, COUNT(*) as count FROM symptoms GROUP BY priority
    `).all();

    const recentActivity = db.prepare(`
      SELECT 
        'appointment' AS type,
        p.name AS patient_name,
        d.name AS doctor_name,
        a.status, a.date, a.created_at AS activity_time
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN users d ON a.doctor_id = d.id
      ORDER BY a.created_at DESC LIMIT 10
    `).all();

    res.json({
      appointmentsByStatus,
      appointmentsByDoctor,
      priorityDistribution,
      recentActivity,
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// GET /admin/doctors — list all doctors
router.get('/doctors', authenticate, authorize('admin', 'patient'), (req, res) => {
  try {
    const db = getDb();
    const doctors = db.prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.is_active,
        d.specialization, d.max_patients_per_day, d.is_available
      FROM users u
      JOIN doctors d ON d.user_id = u.id
      WHERE u.role = 'doctor'
      ORDER BY u.name
    `).all();

    res.json({ doctors });
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({ error: 'Failed to fetch doctors' });
  }
});

module.exports = router;
