import fs        from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { parse } from 'csv-parse/sync';
import { pool }  from '../config/postgres.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

// ─────────────────────────────────────────────────────────────
// CONFIG DEBUG
// ─────────────────────────────────────────────────────────────
const DEBUG = process.env.DEBUG_MIGRATION === 'true';

const log = {
  info:  (msg) => console.log(msg),
  debug: (msg) => DEBUG && console.log(`   🔍 [DEBUG] ${msg}`),
  warn:  (msg) => console.warn(`   ⚠️  ${msg}`),
  error: (msg) => console.error(`   ❌ ${msg}`),
};

// ─────────────────────────────────────────────────────────────
// UTILIDADES
// ─────────────────────────────────────────────────────────────

const CSV_PATH = join(__dirname, '../../data/simulation_saludplus_data.csv');

const readCSV = () => {
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`CSV no encontrado en: ${CSV_PATH}`);
  }

  const content = fs.readFileSync(CSV_PATH, 'utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  // ── DEBUG: muestra headers y primera fila ──
  log.debug(`Headers detectados: ${Object.keys(rows[0]).join(', ')}`);
  log.debug(`Total filas leídas: ${rows.length}`);
  log.debug(`Primera fila:\n${JSON.stringify(rows[0], null, 2)}`);

  return rows;
};

/**
 * Valida que una fila tenga todos los campos requeridos.
 * Lanza error descriptivo si falta alguno.
 */
const validateRow = (row, index) => {
  const required = [
    'appointment_id',
    'appointment_date',
    'patient_name',
    'patient_email',
    'doctor_name',
    'doctor_email',
    'specialty',
    'treatment_code',
    'treatment_description',
    'treatment_cost',
    'insurance_provider',
    'coverage_percentage',
    'amount_paid',
  ];

  const missing = required.filter(field => {
    const val = row[field];
    return val === undefined || val === null || val.toString().trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Fila ${index + 1} (${row.appointment_id || 'ID desconocido'}) ` +
      `tiene campos vacíos o nulos: [${missing.join(', ')}]\n` +
      `Valores de la fila: ${JSON.stringify(row)}`
    );
  }
};

const uniqueBy = (rows, key) => {
  const seen = new Set();
  return rows.filter(row => {
    const val = row[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
};

// ─────────────────────────────────────────────────────────────
// PASO 0: VALIDAR CSV COMPLETO (nuevo paso)
// ─────────────────────────────────────────────────────────────

const validateCSV = (rows) => {
  log.info('\n🔎 [0/6] Validando integridad del CSV...');

  let errors = 0;

  rows.forEach((row, index) => {
    try {
      validateRow(row, index);
      log.debug(`Fila ${index + 1} (${row.appointment_id}) → OK`);
    } catch (err) {
      log.warn(err.message);
      errors++;
    }
  });

  if (errors > 0) {
    throw new Error(`CSV inválido: ${errors} fila(s) con problemas. Revisa los warnings anteriores.`);
  }

  log.info(`   ✅ Todas las ${rows.length} filas son válidas`);
};

// ─────────────────────────────────────────────────────────────
// PASO 1: SPECIALTIES
// ─────────────────────────────────────────────────────────────

const migrateSpecialties = async (client, rows) => {
  log.info('\n📌 [1/6] Migrando especialidades...');

  // Filtra valores vacíos antes de insertar
  const specialties = [...new Set(
    rows
      .map(r => r.specialty?.trim())
      .filter(s => s && s.length > 0)   // ← elimina null/undefined/vacíos
  )];

  log.debug(`Especialidades únicas encontradas: ${specialties.join(', ')}`);

  if (specialties.length === 0) {
    throw new Error('No se encontraron especialidades válidas en el CSV');
  }

  const specialtyMap = new Map();

  for (const name of specialties) {
    log.debug(`Insertando especialidad: "${name}"`);

    const result = await client.query(
      `INSERT INTO specialties (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [name]
    );
    specialtyMap.set(name, result.rows[0].id);
    log.info(`   ✔ Especialidad: ${name} (id: ${result.rows[0].id})`);
  }

  log.info(`   📊 Total especialidades: ${specialtyMap.size}`);
  return specialtyMap;
};

// ─────────────────────────────────────────────────────────────
// PASO 2: PATIENTS
// ─────────────────────────────────────────────────────────────

const migratePatients = async (client, rows) => {
  log.info('\n👤 [2/6] Migrando pacientes...');

  const uniquePatients = uniqueBy(rows, 'patient_email');
  const patientMap = new Map();

  for (const row of uniquePatients) {
    log.debug(`Insertando paciente: "${row.patient_name}" <${row.patient_email}>`);

    const result = await client.query(
      `INSERT INTO patients (name, email, phone, address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET name    = EXCLUDED.name,
             phone   = EXCLUDED.phone,
             address = EXCLUDED.address
       RETURNING id`,
      [row.patient_name, row.patient_email, row.patient_phone, row.patient_address]
    );
    patientMap.set(row.patient_email, result.rows[0].id);
    log.info(`   ✔ Paciente: ${row.patient_name} (id: ${result.rows[0].id})`);
  }

  log.info(`   📊 Total pacientes: ${patientMap.size}`);
  return patientMap;
};

// ─────────────────────────────────────────────────────────────
// PASO 3: DOCTORS
// ─────────────────────────────────────────────────────────────

const migrateDoctors = async (client, rows, specialtyMap) => {
  log.info('\n🩺 [3/6] Migrando médicos...');

  const uniqueDoctors = uniqueBy(rows, 'doctor_email');
  const doctorMap = new Map();

  for (const row of uniqueDoctors) {
    const specialtyId = specialtyMap.get(row.specialty?.trim());
    log.debug(`Doctor: "${row.doctor_name}" | Specialty: "${row.specialty}" | specialty_id: ${specialtyId}`);

    if (!specialtyId) {
      throw new Error(
        `Especialidad "${row.specialty}" del doctor "${row.doctor_name}" no fue migrada.\n` +
        `Especialidades disponibles: ${[...specialtyMap.keys()].join(', ')}`
      );
    }

    const result = await client.query(
      `INSERT INTO doctors (name, email, specialty_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET name         = EXCLUDED.name,
             specialty_id = EXCLUDED.specialty_id
       RETURNING id`,
      [row.doctor_name, row.doctor_email, specialtyId]
    );
    doctorMap.set(row.doctor_email, result.rows[0].id);
    log.info(`   ✔ Doctor: ${row.doctor_name} → ${row.specialty} (id: ${result.rows[0].id})`);
  }

  log.info(`   📊 Total médicos: ${doctorMap.size}`);
  return doctorMap;
};

// ─────────────────────────────────────────────────────────────
// PASO 4: INSURANCES
// ─────────────────────────────────────────────────────────────

const migrateInsurances = async (client, rows) => {
  log.info('\n🏥 [4/6] Migrando seguros médicos...');

  const uniqueInsurances = uniqueBy(rows, 'insurance_provider');
  const insuranceMap = new Map();

  for (const row of uniqueInsurances) {
    log.debug(`Seguro: "${row.insurance_provider}" | Cobertura: ${row.coverage_percentage}%`);

    const result = await client.query(
      `INSERT INTO insurances (provider, coverage_percentage)
       VALUES ($1, $2)
       ON CONFLICT (provider) DO UPDATE
         SET coverage_percentage = EXCLUDED.coverage_percentage
       RETURNING id`,
      [row.insurance_provider, parseFloat(row.coverage_percentage)]
    );
    insuranceMap.set(row.insurance_provider, result.rows[0].id);
    log.info(`   ✔ Seguro: ${row.insurance_provider} (${row.coverage_percentage}%) (id: ${result.rows[0].id})`);
  }

  log.info(`   📊 Total seguros: ${insuranceMap.size}`);
  return insuranceMap;
};

// ─────────────────────────────────────────────────────────────
// PASO 5: TREATMENTS
// ─────────────────────────────────────────────────────────────

const migrateTreatments = async (client, rows) => {
  log.info('\n💊 [5/6] Migrando tratamientos...');

  const uniqueTreatments = uniqueBy(rows, 'treatment_code');
  const treatmentMap = new Map();

  for (const row of uniqueTreatments) {
    log.debug(`Tratamiento: "${row.treatment_code}" | Costo: ${row.treatment_cost}`);

    const result = await client.query(
      `INSERT INTO treatments (code, description, cost)
       VALUES ($1, $2, $3)
       ON CONFLICT (code) DO UPDATE
         SET description = EXCLUDED.description,
             cost        = EXCLUDED.cost
       RETURNING id`,
      [row.treatment_code, row.treatment_description, parseFloat(row.treatment_cost)]
    );
    treatmentMap.set(row.treatment_code, result.rows[0].id);
    log.info(`   ✔ Tratamiento: ${row.treatment_code} - ${row.treatment_description}`);
  }

  log.info(`   📊 Total tratamientos: ${treatmentMap.size}`);
  return treatmentMap;
};

// ─────────────────────────────────────────────────────────────
// PASO 6: APPOINTMENTS
// ─────────────────────────────────────────────────────────────

const migrateAppointments = async (client, rows, { patientMap, doctorMap, treatmentMap, insuranceMap }) => {
  log.info('\n📅 [6/6] Migrando citas médicas...');

  let inserted = 0;
  let skipped  = 0;

  for (const row of rows) {
    const patientId   = patientMap.get(row.patient_email);
    const doctorId    = doctorMap.get(row.doctor_email);
    const treatmentId = treatmentMap.get(row.treatment_code);
    const insuranceId = insuranceMap.get(row.insurance_provider);

    log.debug(
      `Cita ${row.appointment_id}: ` +
      `patient_id=${patientId} doctor_id=${doctorId} ` +
      `treatment_id=${treatmentId} insurance_id=${insuranceId}`
    );

    if (!patientId || !doctorId || !treatmentId) {
      log.warn(`Cita ${row.appointment_id} omitida: FK faltante → ` +
        `patient=${patientId} doctor=${doctorId} treatment=${treatmentId}`);
      skipped++;
      continue;
    }

    await client.query(
      `INSERT INTO appointments
         (appointment_id, appointment_date, patient_id, doctor_id, treatment_id, insurance_id, amount_paid)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (appointment_id) DO NOTHING`,
      [row.appointment_id, row.appointment_date, patientId, doctorId, treatmentId, insuranceId, parseFloat(row.amount_paid)]
    );
    inserted++;
  }

  log.info(`   📊 Citas insertadas: ${inserted} | Omitidas: ${skipped}`);
};

// ─────────────────────────────────────────────────────────────
// ORQUESTADOR PRINCIPAL
// ─────────────────────────────────────────────────────────────

const runMigration = async () => {
  log.info('🚀 Iniciando migración CSV → PostgreSQL...');
  log.info(`🔧 Modo DEBUG: ${DEBUG ? 'ACTIVADO' : 'desactivado'}`);
  log.info('═'.repeat(50));

  const client = await pool.connect();

  try {
    const rows = readCSV();
    log.info(`📂 CSV leído: ${rows.length} filas encontradas`);

    await client.query('BEGIN');

    // Nuevo: valida ANTES de insertar
    validateCSV(rows);

    const specialtyMap = await migrateSpecialties(client, rows);
    const patientMap   = await migratePatients(client, rows);
    const doctorMap    = await migrateDoctors(client, rows, specialtyMap);
    const insuranceMap = await migrateInsurances(client, rows);
    const treatmentMap = await migrateTreatments(client, rows);

    await migrateAppointments(client, rows, { patientMap, doctorMap, treatmentMap, insuranceMap });

    await client.query('COMMIT');

    log.info('\n' + '═'.repeat(50));
    log.info('✅ Migración completada exitosamente');
    log.info('═'.repeat(50));

    return {
      patients:     patientMap.size,
      doctors:      doctorMap.size,
      insurances:   insuranceMap.size,
      appointments: rows.length,
      csvPath:      CSV_PATH,
    };

  } catch (error) {
    await client.query('ROLLBACK');
    log.error('Migración fallida — ROLLBACK ejecutado');
    log.error(`Error: ${error.message}`);
    if (DEBUG) console.error(error.stack);
    throw error;
  } finally {
    client.release();
  }
};

export { runMigration };