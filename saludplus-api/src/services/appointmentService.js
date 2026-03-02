import { query } from '../config/postgres.js';

/**
 * Retorna todas las citas con todos sus datos relacionados.
 * Soporta filtros opcionales por fecha.
 */
const getAllAppointments = async ({ from, to } = {}) => {
  let sql = `
    SELECT
      a.appointment_id,
      a.appointment_date,
      p.name          AS patient,
      p.email         AS patient_email,
      d.name          AS doctor,
      s.name          AS specialty,
      t.code          AS treatment_code,
      t.description   AS treatment,
      t.cost          AS treatment_cost,
      i.provider      AS insurance,
      i.coverage_percentage,
      a.amount_paid
    FROM appointments a
    JOIN patients    p ON p.id = a.patient_id
    JOIN doctors     d ON d.id = a.doctor_id
    JOIN specialties s ON s.id = d.specialty_id
    JOIN treatments  t ON t.id = a.treatment_id
    LEFT JOIN insurances i ON i.id = a.insurance_id
  `;

  const params = [];

  // Filtros de fecha opcionales
  if (from && to) {
    params.push(from, to);
    sql += ` WHERE a.appointment_date BETWEEN $1 AND $2`;
  } else if (from) {
    params.push(from);
    sql += ` WHERE a.appointment_date >= $1`;
  } else if (to) {
    params.push(to);
    sql += ` WHERE a.appointment_date <= $1`;
  }

  sql += ` ORDER BY a.appointment_date DESC`;

  const result = await query(sql, params);
  return result.rows;
};

/**
 * Retorna una cita por su appointment_id (Ej: APT-1001).
 */
const getAppointmentById = async (appointmentId) => {
  const result = await query(
    `SELECT
       a.appointment_id,
       a.appointment_date,
       p.name          AS patient,
       p.email         AS patient_email,
       p.phone         AS patient_phone,
       p.address       AS patient_address,
       d.name          AS doctor,
       d.email         AS doctor_email,
       s.name          AS specialty,
       t.code          AS treatment_code,
       t.description   AS treatment,
       t.cost          AS treatment_cost,
       i.provider      AS insurance,
       i.coverage_percentage,
       a.amount_paid
     FROM appointments a
     JOIN patients    p ON p.id = a.patient_id
     JOIN doctors     d ON d.id = a.doctor_id
     JOIN specialties s ON s.id = d.specialty_id
     JOIN treatments  t ON t.id = a.treatment_id
     LEFT JOIN insurances i ON i.id = a.insurance_id
     WHERE a.appointment_id = $1`,
    [appointmentId]
  );
  return result.rows[0] || null;
};

export { getAllAppointments, getAppointmentById };