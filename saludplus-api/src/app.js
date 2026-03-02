import express from 'express';

import patientsRouter     from './routes/patients.js';
import doctorsRouter      from './routes/doctors.js';
import appointmentsRouter from './routes/appoitments.js';
import reportsRouter      from './routes/reports.js';
import clinicalRecordsRouter from './routes/clinicalRecords.js';
import migrateRouter from './routes/migrate.js';

const app = express();

// ─────────────────────────────────────────
// MIDDLEWARES
// ─────────────────────────────────────────
app.use(express.json());

// Log de cada request
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ─────────────────────────────────────────
// RUTAS
// ─────────────────────────────────────────
app.use('/api/patients',     patientsRouter);
app.use('/api/doctors',      doctorsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/reports',      reportsRouter);
app.use('/api/clinical-records', clinicalRecordsRouter);
app.use('/api/migrate', migrateRouter); 

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.url}` });
});

// Error handler global
app.use((err, _req, res, _next) => {
  console.error('💥 Error no controlado:', err.message);
  res.status(500).json({ error: 'Error interno del servidor', detail: err.message });
});

export default app;