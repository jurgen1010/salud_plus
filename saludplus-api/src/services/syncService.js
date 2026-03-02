import { query }      from '../config/postgres.js';
import PatientHistory from '../models/PatientHistory.js';

/**
 * Obtiene todos los pacientes con sus citas desde PostgreSQL.
 */
const fetchPatientsWithAppointments = async () => {
  const result = await query(
    `SELECT
       p.name            AS patient_name,
       p.email           AS patient_email,
       a.appointment_id,
       a.appointment_date,
       a.amount_paid,
       d.name            AS doctor_name,
       d.email           AS doctor_email,
       s.name            AS specialty,
       t.code            AS treatment_code,
       t.description     AS treatment_description,
       t.cost            AS treatment_cost,
       i.provider        AS insurance_provider,
       i.coverage_percentage
     FROM patients p
     LEFT JOIN appointments a ON a.patient_id   = p.id
     LEFT JOIN doctors      d ON d.id           = a.doctor_id
     LEFT JOIN specialties  s ON s.id           = d.specialty_id
     LEFT JOIN treatments   t ON t.id           = a.treatment_id
     LEFT JOIN insurances   i ON i.id           = a.insurance_id
     ORDER BY p.email, a.appointment_date`
  );
  return result.rows;
};

/**
 * Agrupa filas planas por paciente siguiendo
 * exactamente la estructura del enunciado A.2
 */
const groupByPatient = (rows) => {
  const map = new Map();

  for (const row of rows) {
    if (!map.has(row.patient_email)) {
      map.set(row.patient_email, {
        patientEmail: row.patient_email,
        patientName:  row.patient_name,
        appointments: [],
      });
    }

    if (row.appointment_id) {
      map.get(row.patient_email).appointments.push({
        appointmentId:        row.appointment_id,
        date:                 row.appointment_date.toISOString().split('T')[0], // "2024-01-07"
        doctorName:           row.doctor_name,
        doctorEmail:          row.doctor_email,
        specialty:            row.specialty,
        treatmentCode:        row.treatment_code,
        treatmentDescription: row.treatment_description,
        treatmentCost:        parseFloat(row.treatment_cost),
        insuranceProvider:    row.insurance_provider || 'SinSeguro',
        coveragePercentage:   parseFloat(row.coverage_percentage) || 0,
        amountPaid:           parseFloat(row.amount_paid),
      });
    }
  }

  return [...map.values()];
};

/**
 * Sincroniza PostgreSQL → MongoDB.
 * Idempotente: upsert por patientEmail.
 */
const syncToMongo = async () => {
  console.log('\n🔄 Iniciando sincronización PostgreSQL → MongoDB...');
  console.log('═'.repeat(50));

  const rows = await fetchPatientsWithAppointments();
  console.log(`📋 Filas obtenidas de PostgreSQL: ${rows.length}`);

  const patients = groupByPatient(rows);
  console.log(`👤 Pacientes a sincronizar: ${patients.length}`);

  let synced = 0;
  let errors = 0;

  for (const patientData of patients) {
    try {
      await PatientHistory.findOneAndUpdate(
        { patientEmail: patientData.patientEmail }, // filtro único, busca por email
        {
          $set: {
            patientName:  patientData.patientName,
            appointments: patientData.appointments,
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true } // 2. Si no existe, crea
      );

      console.log(`   ✔ ${patientData.patientName} (${patientData.patientEmail}) → ${patientData.appointments.length} citas`);
      synced++;

    } catch (error) {
      console.error(`   ❌ Error sincronizando ${patientData.patientEmail}: ${error.message}`);
      errors++;
    }
  }

  console.log('═'.repeat(50));
  console.log(`✅ Sincronización completada: ${synced} exitosos | ${errors} errores`);
  console.log('═'.repeat(50));

  return { synced, errors, total: patients.length };
};

export { syncToMongo };