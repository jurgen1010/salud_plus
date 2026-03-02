import { Router } from 'express';
import { getBillingReport, getReportByDoctor, getReportByInsurance } from '../services/reportService.js';

const router = Router();

// GET /api/reports/billing
router.get('/billing', async (_req, res) => {
  try {
    const data = await getBillingReport();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/by-doctor
router.get('/by-doctor', async (_req, res) => {
  try {
    const data = await getReportByDoctor();
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/by-insurance
router.get('/by-insurance', async (_req, res) => {
  try {
    const data = await getReportByInsurance();
    res.json({ total: data.length, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;