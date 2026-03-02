-- ============================================================
-- SALUDPLUS - Schema Relacional
-- Ejecutar en orden, el script es idempotente
-- ============================================================
-- ============================================================
-- Crear Base de Datos
-- ============================================================

-- ─────────────────────────────────────────
-- 1. SPECIALTIES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS specialties (
  id   SERIAL      PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

-- ─────────────────────────────────────────
-- 2. PATIENTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id      SERIAL       PRIMARY KEY,
  name    VARCHAR(150) NOT NULL,
  email   VARCHAR(150) NOT NULL UNIQUE,   -- fuente única de verdad
  phone   VARCHAR(20),
  address VARCHAR(255)
);

-- ─────────────────────────────────────────
-- 3. DOCTORS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doctors (
  id           SERIAL       PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  email        VARCHAR(150) NOT NULL UNIQUE,
  specialty_id INT          NOT NULL REFERENCES specialties(id)
);

-- ─────────────────────────────────────────
-- 4. INSURANCES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS insurances (
  id                  SERIAL       PRIMARY KEY,
  provider            VARCHAR(100) NOT NULL UNIQUE,
  coverage_percentage NUMERIC(5,2) NOT NULL CHECK (coverage_percentage BETWEEN 0 AND 100)
);

-- ─────────────────────────────────────────
-- 5. TREATMENTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS treatments (
  id          SERIAL       PRIMARY KEY,
  code        VARCHAR(20)  NOT NULL UNIQUE,
  description VARCHAR(200) NOT NULL,
  cost        NUMERIC(12,2) NOT NULL CHECK (cost > 0)
);

-- ─────────────────────────────────────────
-- 6. APPOINTMENTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id               SERIAL       PRIMARY KEY,
  appointment_id   VARCHAR(20)  NOT NULL UNIQUE,  -- Ej: APT-1001
  appointment_date DATE         NOT NULL,
  patient_id       INT          NOT NULL REFERENCES patients(id),
  doctor_id        INT          NOT NULL REFERENCES doctors(id),
  treatment_id     INT          NOT NULL REFERENCES treatments(id),
  insurance_id     INT          REFERENCES insurances(id),  -- nullable: SinSeguro
  amount_paid      NUMERIC(12,2) NOT NULL CHECK (amount_paid >= 0)
);

-- ─────────────────────────────────────────
-- 7. ÍNDICES ESTRATÉGICOS
-- ─────────────────────────────────────────

-- Búsquedas frecuentes por email de paciente
CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email);

-- Historial de citas por paciente
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);

-- Reporte de recaudación por seguro
CREATE INDEX IF NOT EXISTS idx_appointments_insurance ON appointments(insurance_id);

-- Filtrado por rango de fechas
CREATE INDEX IF NOT EXISTS idx_appointments_date  ON appointments(appointment_date);

-- Búsqueda de doctor por email
CREATE INDEX IF NOT EXISTS idx_doctors_email  ON doctors(email);