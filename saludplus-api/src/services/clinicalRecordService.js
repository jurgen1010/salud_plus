import PatientHistory from '../models/PatientHistory.js';

/**
 * Retorna todos los historiales clínicos.
 * Solo muestra email, nombre y resumen de citas.
 */
const getAllHistories = async () => {
  return await PatientHistory.find(
    {},
    { patientEmail: 1, patientName: 1, appointments: 1 } // proyección
  ).sort({ patientName: 1 });
};

/**
 * Retorna el historial completo de un paciente por email.
 */
const getHistoryByEmail = async (email) => {
  const record = await PatientHistory.findOne({ patientEmail: email });
  return record || null;
};

/**
 * Retorna todas las citas de un paciente filtradas por especialidad.
 */
const getHistoryBySpecialty = async (email, specialty) => {
  const record = await PatientHistory.findOne(
    { patientEmail: email },
    { patientEmail: 1, patientName: 1, appointments: 1 }
  );

  if (!record) return null;

  return {
    patientEmail: record.patientEmail,
    patientName:  record.patientName,
    appointments: record.appointments.filter(
      a => a.specialty.toLowerCase() === specialty.toLowerCase()
    ),
  };
};

/**
 * Retorna una cita específica por appointmentId dentro del historial.
 */
const getAppointmentFromHistory = async (appointmentId) => {
  const record = await PatientHistory.findOne(
    { 'appointments.appointmentId': appointmentId },
    { patientEmail: 1, patientName: 1, 'appointments.$': 1 } // solo trae la cita que coincide
  );

  if (!record) return null;

  return {
    patientEmail: record.patientEmail,
    patientName:  record.patientName,
    appointment:  record.appointments[0],
  };
};

/**
 * Agrega una nota a una cita específica.
 * Ejemplo de actualización parcial en MongoDB.
 */
const addNoteToAppointment = async (email, appointmentId, note) => {
  const result = await PatientHistory.findOneAndUpdate(
    {
      patientEmail:                email,
      'appointments.appointmentId': appointmentId,
    },
    {
      $set: { 'appointments.$.notes': note }, // actualiza solo esa cita
    },
    { new: true }
  );

  return result || null;
};

export {
  getAllHistories,
  getHistoryByEmail,
  getHistoryBySpecialty,
  getAppointmentFromHistory,
  addNoteToAppointment,
};