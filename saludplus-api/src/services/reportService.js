import { query } from '../config/postgres.js';

/**
 * Reporte de facturación general.
 * Total recaudado, total cubierto por seguros, total pagado por pacientes.
 */
const getBillingReport = async () => {
  const result = await query(
    `SELECT
       COUNT(*)                              AS total_appointments,
       SUM(t.cost)                           AS total_treatment_cost,
       SUM(t.cost - a.amount_paid)           AS total_covered_by_insurance,
       SUM(a.amount_paid)                    AS total_paid_by_patients
     FROM appointments a
     JOIN treatments t ON t.id = a.treatment_id`
  );
  return result.rows[0];
};

/**
 * Reporte de citas y recaudación agrupado por médico.
 */
const getReportByDoctor = async () => {
  const result = await query(
    `SELECT
       d.name                   AS doctor,
       s.name                   AS specialty,
       COUNT(a.id)              AS total_appointments,
       SUM(t.cost)              AS total_billed,
       SUM(a.amount_paid)       AS total_collected
     FROM appointments a
     JOIN doctors      d ON d.id = a.doctor_id
     JOIN specialties  s ON s.id = d.specialty_id
     JOIN treatments   t ON t.id = a.treatment_id
     GROUP BY d.id, d.name, s.name
     ORDER BY total_collected DESC`
  );
  return result.rows;
};

/**
 * Reporte agrupado por aseguradora.
 * Muestra cuánto cubre cada seguro.
 */
const getReportByInsurance = async () => {
  const result = await query(
    `SELECT
       COALESCE(i.provider, 'Sin Seguro')   AS insurance,
       COALESCE(i.coverage_percentage, 0)   AS coverage_pct,
       COUNT(a.id)                          AS total_appointments,
       SUM(t.cost)                          AS total_billed,
       SUM(t.cost - a.amount_paid)          AS total_covered,
       SUM(a.amount_paid)                   AS total_paid_by_patient
     FROM appointments a
     JOIN treatments   t ON t.id = a.treatment_id
     LEFT JOIN insurances i ON i.id = a.insurance_id
     GROUP BY i.provider, i.coverage_percentage
     ORDER BY total_covered DESC`
  );
  return result.rows;
};

export { getBillingReport, getReportByDoctor, getReportByInsurance };