import { Router } from 'express';
import { runFullMigration } from '../services/migrationRouteService.js';
import { query }            from '../config/postgres.js';
import PatientHistory       from '../models/PatientHistory.js';

const router = Router();

// ─────────────────────────────────────────
// POST /api/migrate
// Ejecuta migración completa CSV → PostgreSQL → MongoDB
// ─────────────────────────────────────────

router.post('/', async (_req, res) => {
  console.log('\n🚀 Iniciando migración completa desde API...');
  console.log('═'.repeat(50));

  try {
    const { postgres, mongo } = await runFullMigration();

    return res.status(200).json({
      ok:      true,
      message: 'Migration completed successfully',
      result: {
        patients:     postgres.patients,
        doctors:      postgres.doctors,
        insurances:   postgres.insurances,
        appointments: postgres.appointments,
        histories:    mongo.synced,
        csvPath:      postgres.csvPath,
      },
    });

  } catch (error) {
    console.error('💥 Error en migración:', error.message);
    return res.status(500).json({
      ok:      false,
      message: 'Migration failed',
      error:   error.message,
    });
  }
});

// ─────────────────────────────────────────
// GET /api/migrate/status
// Verifica el estado actual de ambas bases de datos
// ─────────────────────────────────────────
router.get('/status', async (_req, res) => {
  try {
    const [patients, appointments, doctors] = await Promise.all([
      query('SELECT COUNT(*) FROM patients'),
      query('SELECT COUNT(*) FROM appointments'),
      query('SELECT COUNT(*) FROM doctors'),
    ]);

    // Conteos en MongoDB
    const mongoCount = await PatientHistory.countDocuments();

    return res.status(200).json({
      success: true,
      status: {
        postgres: {
          patients:     parseInt(patients.rows[0].count),
          appointments: parseInt(appointments.rows[0].count),
          doctors:      parseInt(doctors.rows[0].count),
        },
        mongo: {
          patient_histories: mongoCount,
        },
      },
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error:   error.message,
    });
  }
});

export default router;