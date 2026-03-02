import { query } from '../config/postgres.js';

/**
 * Retorna todos los médicos con su especialidad.
 */
const getAllDoctors = async () => {
  const result = await query(
    `SELECT
       d.id,
       d.name,
       d.email,
       s.name AS specialty
     FROM doctors    d
     JOIN specialties s ON s.id = d.specialty_id
     ORDER BY s.name, d.name`
  );
  return result.rows;
};

/**
 * Retorna un médico por ID con sus citas asignadas.
 */
const getDoctorById = async (id) => {
  const doctorResult = await query(
    `SELECT
       d.id,
       d.name,
       d.email,
       s.name AS specialty
     FROM doctors    d
     JOIN specialties s ON s.id = d.specialty_id
     WHERE d.id = $1`,
    [id]
  );

  if (doctorResult.rows.length === 0) return null;

  const appointmentsResult = await query(
    `SELECT
       a.appointment_id,
       a.appointment_date,
       p.name        AS patient,
       t.description AS treatment,
       t.cost        AS treatment_cost,
       a.amount_paid
     FROM appointments a
     JOIN patients   p ON p.id = a.patient_id
     JOIN treatments t ON t.id = a.treatment_id
     WHERE a.doctor_id = $1
     ORDER BY a.appointment_date DESC`,
    [id]
  );

  return {
    ...doctorResult.rows[0],
    appointments: appointmentsResult.rows,
  };
};

/**
 * Retorna médicos filtrados por especialidad.
 */
const getDoctorsBySpecialty = async (specialty) => {
  const result = await query(
    `SELECT
       d.id,
       d.name,
       d.email,
       s.name AS specialty
     FROM doctors     d
     JOIN specialties s ON s.id = d.specialty_id
     WHERE s.name ILIKE $1
     ORDER BY d.name`,
    [`%${specialty}%`]
  );
  return result.rows;
};

export { getAllDoctors, getDoctorById, getDoctorsBySpecialty };