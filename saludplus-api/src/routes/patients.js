import { Router } from 'express';
import { getAllPatients, getPatientById, searchPatients } from '../services/patientService.js';

const router = Router();

// GET /api/patients
// GET /api/patients?search=ana
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    const data = search
      ? await searchPatients(search)
      : await getAllPatients();
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/patients/:id
router.get('/:id', async (req, res) => {
  try {
    const patient = await getPatientById(req.params.id);
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrado' });
    res.json(patient);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;