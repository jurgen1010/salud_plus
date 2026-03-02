import { query } from '../config/postgres.js';

/**
 * Retorna todos los pacientes únicos.
 * Sin duplicados — una sola fila por paciente.
 */
const getAllPatients = async () => {
  const result = await query(
    `SELECT
       id,
       name,
       email,
       phone,
       address
     FROM patients
     ORDER BY name ASC`
  );
  return result.rows;
};

/**
 * Retorna un paciente por su ID junto con
 * el historial completo de sus citas.
 */
const getPatientById = async (id) => {
  // Datos del paciente
  const patientResult = await query(
    `SELECT id, name, email, phone, address
     FROM patients
     WHERE id = $1`,
    [id]
  );

  if (patientResult.rows.length === 0) {
    return null;
  }

  // Historial de citas del paciente
  const appointmentsResult = await query(
    `SELECT
       a.appointment_id,
       a.appointment_date,
       d.name          AS doctor,
       s.name          AS specialty,
       t.code          AS treatment_code,
       t.description   AS treatment,
       t.cost          AS treatment_cost,
       i.provider      AS insurance,
       i.coverage_percentage,
       a.amount_paid
     FROM appointments a
     JOIN doctors      d ON d.id = a.doctor_id
     JOIN specialties  s ON s.id = d.specialty_id
     JOIN treatments   t ON t.id = a.treatment_id
     LEFT JOIN insurances i ON i.id = a.insurance_id
     WHERE a.patient_id = $1
     ORDER BY a.appointment_date DESC`,
    [id]
  );

  return {
    ...patientResult.rows[0],
    appointments: appointmentsResult.rows,
  };
};

/**
 * Busca pacientes por nombre o email.
 * Búsqueda parcial, case-insensitive.
 */
const searchPatients = async (term) => {
  const result = await query(
    `SELECT id, name, email, phone, address
     FROM patients
     WHERE name  ILIKE $1
        OR email ILIKE $1
     ORDER BY name ASC`,
    [`%${term}%`]
  );
  return result.rows;
};

export { getAllPatients, getPatientById, searchPatients };