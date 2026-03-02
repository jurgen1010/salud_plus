import { Router } from 'express';
import { getAllDoctors, getDoctorById, getDoctorsBySpecialty } from '../services/doctorService.js';

const router = Router();

// GET /api/doctors
// GET /api/doctors?specialty=cardiology
router.get('/', async (req, res) => {
  try {
    const { specialty } = req.query;
    const data = specialty
      ? await getDoctorsBySpecialty(specialty)
      : await getAllDoctors();
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/doctors/:id
router.get('/:id', async (req, res) => {
  try {
    const doctor = await getDoctorById(req.params.id);
    if (!doctor) return res.status(404).json({ error: 'Médico no encontrado' });
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;