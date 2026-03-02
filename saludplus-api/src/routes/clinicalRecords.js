import { Router } from 'express';
import {
  getAllHistories,
  getHistoryByEmail,
  getHistoryBySpecialty,
  getAppointmentFromHistory,
  addNoteToAppointment,
} from '../services/clinicalRecordService.js';

const router = Router();

// ─────────────────────────────────────────
// GET /api/clinical-records
// Retorna todos los historiales
// ─────────────────────────────────────────
router.get('/', async (_req, res) => {
  try {
    const data = await getAllHistories();
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────
// GET /api/clinical-records/:email
// Historial completo de un paciente
// ─────────────────────────────────────────
router.get('/:email', async (req, res) => {
  try {
    const record = await getHistoryByEmail(req.params.email);
    if (!record) return res.status(404).json({ error: 'Historial no encontrado' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────
// GET /api/clinical-records/:email/specialty/:specialty
// Citas de un paciente filtradas por especialidad
// ─────────────────────────────────────────
router.get('/:email/specialty/:specialty', async (req, res) => {
  try {
    const { email, specialty } = req.params;
    const data = await getHistoryBySpecialty(email, specialty);
    if (!data) return res.status(404).json({ error: 'Historial no encontrado' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────
// GET /api/clinical-records/appointment/:appointmentId
// Busca una cita específica en todos los historiales
// ─────────────────────────────────────────
router.get('/appointment/:appointmentId', async (req, res) => {
  try {
    const data = await getAppointmentFromHistory(req.params.appointmentId);
    if (!data) return res.status(404).json({ error: 'Cita no encontrada' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────
// PATCH /api/clinical-records/:email/appointment/:appointmentId/notes
// Agrega una nota a una cita específica
// Body: { "note": "Paciente con alergia a la penicilina" }
// ─────────────────────────────────────────
router.patch('/:email/appointment/:appointmentId/notes', async (req, res) => {
  try {
    const { email, appointmentId } = req.params;
    const { note } = req.body;

    if (!note) return res.status(400).json({ error: 'El campo note es requerido' });

    const updated = await addNoteToAppointment(email, appointmentId, note);
    if (!updated) return res.status(404).json({ error: 'Paciente o cita no encontrada' });

    res.json({ message: 'Nota agregada exitosamente', data: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;