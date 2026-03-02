import { Router } from 'express';
import { getAllAppointments, getAppointmentById } from '../services/appointmentService.js';

const router = Router();

// GET /api/appointments
// GET /api/appointments?from=2024-01-01&to=2024-06-30
router.get('/', async (req, res) => {
  try {
    const { from, to } = req.query;
    const data = await getAllAppointments({ from, to });
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/appointments/APT-1001
router.get('/:appointmentId', async (req, res) => {
  try {
    const appointment = await getAppointmentById(req.params.appointmentId);
    if (!appointment) return res.status(404).json({ error: 'Cita no encontrada' });
    res.json(appointment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;