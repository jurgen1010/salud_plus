# 🏥 SaludPlus API - Persistencia Híbrida

Sistema de gestión médica que combina **PostgreSQL** y **MongoDB** para
optimizar tanto la integridad de datos como la velocidad de consulta.

---

## 📋 Tabla de Contenidos

1. [¿Qué hace este proyecto?](#-qué-hace-este-proyecto)
2. [Arquitectura](#-arquitectura)
3. [Requisitos previos](#-requisitos-previos)
4. [Instalación](#-instalación)
5. [Configuración](#-configuración)
6. [Estructura del proyecto](#-estructura-del-proyecto)
7. [Flujo de datos](#-flujo-de-datos)
8. [Endpoints disponibles](#-endpoints-disponibles)
9. [Cómo ejecutar el proyecto](#-cómo-ejecutar-el-proyecto)
10. [Pruebas con Postman](#-pruebas-con-postman)

---

## 🎯 ¿Qué hace este proyecto?

SaludPlus es una API REST que gestiona información de una clínica médica.
Usa **dos bases de datos al mismo tiempo**, cada una haciendo lo que mejor sabe:

| Motor | ¿Para qué se usa? |
|-------|-------------------|
| **PostgreSQL** | Guardar pacientes, médicos, citas y facturas con reglas estrictas |
| **MongoDB** | Guardar el historial completo del paciente listo para leer rápido |
| **CSV** | Fuente de datos históricos que se migran al sistema |

> 💡 **Analogía:** PostgreSQL es como un archivero ordenado con reglas estrictas.
> MongoDB es como una carpeta personal del paciente con todo junto y listo.

---

## 🏗️ Arquitectura

```
📄 CSV (datos crudos)
        ↓  POST /api/migrate
🐘 PostgreSQL (datos normalizados)
        ↓  POST /api/migrate (paso 2 automático)
🍃 MongoDB (documentos por paciente)
        ↓  consulta rápida
🌐 API REST (respuestas al cliente)
```

### ¿Por qué dos bases de datos?

- **PostgreSQL** garantiza que los datos financieros y de citas sean consistentes
- **MongoDB** permite leer el historial completo de un paciente **sin hacer joins**
- Esto hace que las consultas de historial sean **hasta 10x más rápidas**

---

## 🛠️ Requisitos Previos

Antes de comenzar, necesitas tener instalado:

### 1. Node.js (v18 o superior)

```bash
# Verificar si ya lo tienes
node --version

# Si no lo tienes, descárgalo de:
# https://nodejs.org
```

### 2. PostgreSQL (v14 o superior)

```bash
# Verificar si ya lo tienes
psql --version
```

> 🪟 **Windows:** Descarga el instalador desde https://www.postgresql.org/download/windows/
>
> 🍎 **Mac:**
> ```bash
> brew install postgresql
> brew services start postgresql
> ```
>
> 🐧 **Linux:**
> ```bash
> sudo apt update
> sudo apt install postgresql postgresql-contrib
> sudo systemctl start postgresql
> ```

### 3. MongoDB (v6 o superior)

```bash
# Verificar si ya lo tienes
mongod --version
```

> 🪟 **Windows:** Descarga desde https://www.mongodb.com/try/download/community
>
> 🍎 **Mac:**
> ```bash
> brew tap mongodb/brew
> brew install mongodb-community
> brew services start mongodb-community
> ```
>
> 🐧 **Linux:**
> ```bash
> sudo apt update
> sudo apt install -y mongodb
> sudo systemctl start mongodb
> ```

---

## 🚀 Instalación

### Paso 1: Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/saludplus-api.git
cd saludplus-api
```

### Paso 2: Instalar dependencias

```bash
npm install
```

Esto instalará todas las librerías necesarias:

| Librería | ¿Para qué sirve? |
|----------|-----------------|
| `express` | Crear el servidor y las rutas API |
| `pg` | Conectarse a PostgreSQL |
| `mongoose` | Conectarse a MongoDB |
| `csv-parse` | Leer el archivo CSV |
| `dotenv` | Leer variables de entorno |
| `cross-env` | Variables de entorno compatibles en Windows/Mac/Linux |

---

## ⚙️ Configuración

### Paso 3: Crear el archivo de variables de entorno

```bash
# Copia el archivo de ejemplo
cp .env.example .env
```

Abre el archivo `.env` y completa los valores:

```env
# ── Servidor ──────────────────────────────
PORT=3000

# ── PostgreSQL ────────────────────────────
POSTGRES_URI=postgres://postgres:root@localhost:5432/saludplus

# ── MongoDB ───────────────────────────────
MONGO_URI=mongodb://localhost:27017/saludplus

# ── Datos crudos ───────────────────────────────
FILE_DATA_CSV=./data/simulation_saludplus_data.csv
```

### Paso 4: Crear la base de datos en PostgreSQL

```bash
# Entrar a PostgreSQL
psql -U postgres

# Dentro de psql, crear la base de datos
CREATE DATABASE saludplus;

# Salir
\q
```

> ⚠️ **Importante:** MongoDB crea la base de datos automáticamente,
> no necesitas crearla manualmente.

---

## 📁 Estructura del Proyecto

```
saludplus-api/
│
├── 📂 src/
│   ├── 📂 config/
│   │   ├── postgres.js           # Conexión a PostgreSQL
│   │   ├── mongodb.js            # Conexión a MongoDB
│   │   └── initSchema.js         # Creación de tablas en PostgreSQL
│   │
│   ├── 📂 models/
│   │   └── PatientHistory.js     # Schema de MongoDB (historial clínico)
│   │
│   ├── 📂 services/
│   │   ├── migrationService.js       # CSV → PostgreSQL
│   │   ├── migrationRouteService.js  # Orquesta migración + sincronización
│   │   ├── syncService.js            # PostgreSQL → MongoDB
│   │   ├── patientService.js         # Consultas de pacientes
│   │   ├── doctorService.js          # Consultas de médicos
│   │   ├── appointmentService.js     # Consultas de citas
│   │   ├── clinicalRecordService.js  # Consultas historial MongoDB
│   │   └── reportService.js          # Generación de reportes
│   │
│   ├── 📂 routes/
│   │   ├── patients.js           # GET /api/patients
│   │   ├── doctors.js            # GET /api/doctors
│   │   ├── appointments.js       # GET /api/appointments
│   │   ├── reports.js            # GET /api/reports
│   │   ├── clinicalRecords.js    # GET /api/clinical-records
│   │   └── migrate.js            # POST /api/migrate
│   │
│   ├── app.js                    # Configuración de Express y rutas
│   └── server.js                 # Punto de entrada del servidor
│
├── 📂 scripts/
│   ├── run-migration.js          # Ejecuta solo migración CSV → PostgreSQL
│   └── run-sync.js               # Ejecuta solo sincronización → MongoDB
│
├── 📂 data/
│   └── simulacro_saludplus_data.csv  # Datos fuente
│
├── 📂 postman/
│   └── SaludPlus_API.postman_collection.json
│
├── .env.example
├── package.json
└── README.md
```

---

## 🔄 Flujo de Datos

El sistema funciona en **3 pasos secuenciales**:

### Paso 1: Migración CSV → PostgreSQL

```
Lee cada fila del CSV
        ↓
Normaliza los datos (separa pacientes, médicos, seguros, tratamientos)
        ↓
Inserta en tablas de PostgreSQL evitando duplicados
```

Las tablas que se crean en PostgreSQL son:

```
patients      → id, name, email
doctors       → id, name, email, specialty
specialties   → id, name
treatments    → id, code, description, cost
insurances    → id, provider, coverage_percentage
appointments  → id, patient_id, doctor_id, treatment_id, insurance_id, date, amount_paid
```

### Paso 2: Sincronización PostgreSQL → MongoDB

```
Lee todos los pacientes de PostgreSQL con sus citas
        ↓
Agrupa todas las citas de cada paciente en un solo objeto
        ↓
Hace upsert en MongoDB (crea si no existe, actualiza si ya existe)
```

El documento en MongoDB queda así:

```json
{
  "patientEmail": "juan@email.com",
  "patientName": "Juan Pérez",
  "appointments": [
    {
      "appointmentId": "APT-1001",
      "date": "2024-01-15",
      "doctorName": "Dra. García",
      "doctorEmail": "garcia@saludplus.com",
      "specialty": "Cardiología",
      "treatmentCode": "TRT-001",
      "treatmentDescription": "Electrocardiograma",
      "treatmentCost": 150000,
      "insuranceProvider": "ProteccionMedica",
      "coveragePercentage": 60,
      "amountPaid": 60000
    }
  ]
}
```

### Paso 3: Consulta rápida desde MongoDB

```
Cliente pide historial del paciente
        ↓
API busca en MongoDB por email
        ↓
Retorna TODO el historial en una sola lectura (sin joins)
```

---

## 🌐 Endpoints Disponibles

### 🔄 Migración — `/api/migrate`

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `POST` | `/api/migrate` | Ejecuta migración completa: CSV → PostgreSQL → MongoDB |
| `GET` | `/api/migrate/status` | Muestra conteos actuales en PostgreSQL y MongoDB |

**Respuesta de `POST /api/migrate`:**
```json
{
  "ok": true,
  "message": "Migration completed successfully",
  "result": {
    "patients": 10,
    "doctors": 8,
    "insurances": 5,
    "appointments": 28,
    "histories": 10,
    "csvPath": "./data/simulacro_saludplus_data.csv"
  }
}
```

**Respuesta de `GET /api/migrate/status`:**
```json
{
  "ok": true,
  "status": {
    "postgres": {
      "patients": 10,
      "doctors": 8,
      "insurances": 5,
      "appointments": 28
    },
    "mongo": {
      "histories": 10
    }
  }
}
```

---

### 👥 Pacientes — `/api/patients`

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `GET` | `/api/patients` | Lista todos los pacientes |
| `GET` | `/api/patients?search=nombre` | Busca pacientes por nombre o email |
| `GET` | `/api/patients/:id` | Obtiene un paciente por ID |

---

### 👨‍⚕️ Médicos — `/api/doctors`

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `GET` | `/api/doctors` | Lista todos los médicos |
| `GET` | `/api/doctors?specialty=Cardiology` | Filtra médicos por especialidad |
| `GET` | `/api/doctors/:id` | Obtiene un médico por ID con sus citas |

---

### 📅 Citas — `/api/appointments`

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `GET` | `/api/appointments` | Lista todas las citas |
| `GET` | `/api/appointments?from=2024-01-01&to=2024-06-30` | Filtra por rango de fechas |
| `GET` | `/api/appointments/:appointmentId` | Obtiene una cita por ID |

---

### 📊 Reportes — `/api/reports`

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `GET` | `/api/reports/billing` | Reporte general de facturación |
| `GET` | `/api/reports/by-doctor` | Recaudación agrupada por médico |
| `GET` | `/api/reports/by-insurance` | Cobertura agrupada por aseguradora |

---

### 🍃 Historial Clínico — `/api/clinical-records` *(MongoDB)*

| Método | Ruta | ¿Qué hace? |
|--------|------|------------|
| `GET` | `/api/clinical-records` | Lista todos los historiales clínicos |
| `GET` | `/api/clinical-records/:email` | Historial completo de un paciente |
| `GET` | `/api/clinical-records/:email/specialty/:specialty` | Citas de un paciente por especialidad |
| `GET` | `/api/clinical-records/appointment/:appointmentId` | Busca una cita específica |
| `PATCH` | `/api/clinical-records/:email/appointment/:appointmentId/notes` | Agrega una nota a una cita |

---

## ▶️ Cómo Ejecutar el Proyecto

### Paso 5: Iniciar el servidor

```bash
# Modo desarrollo (reinicia automáticamente al guardar cambios)
npm run dev

# Modo producción
npm start
```

Deberías ver en la terminal:

```
═══════════════════════════════════════════════════
🔧 Iniciando servicios...
═══════════════════════════════════════════════════

📦 [1/3] Conectando a PostgreSQL...
✅ PostgreSQL conectado

📋 [2/3] Verificando schema PostgreSQL...
✅ Schema verificado

🍃 [3/3] Conectando a MongoDB...
✅ MongoDB conectado

🚀 Servidor corriendo en http://localhost:3000
═══════════════════════════════════════════════════
```

### Paso 6: Ejecutar la migración completa

```bash
# Opción A: Usando el endpoint (con el servidor corriendo)
curl -X POST http://localhost:3000/api/migrate

# Opción B: Scripts individuales (sin necesidad del servidor)
npm run schema    # Crea las tablas en PostgreSQL
npm run migrate   # Migra CSV → PostgreSQL
npm run sync      # Sincroniza PostgreSQL → MongoDB

# Opción C: Todo en un solo comando
npm run setup
```

---

## 🧪 Pruebas con Postman

### Opción A: Importar la colección incluida

1. Abre Postman
2. Clic en **Import**
3. Selecciona el archivo `postman/SaludPlus_API.postman_collection.json`
4. Ejecuta las peticiones en este orden:
   - ✅ `GET /health` → verifica que el servidor esté corriendo
   - ✅ `POST /api/migrate` → migra y sincroniza los datos
   - ✅ `GET /api/migrate/status` → verifica los conteos
   - ✅ `GET /api/patients` → lista los pacientes
   - ✅ `GET /api/clinical-records` → lista los historiales desde MongoDB

### Opción B: Variables de entorno en Postman

Crea una variable de entorno en Postman:

```
Variable:     baseUrl
Valor:        http://localhost:3000
```

---

## ❓ Problemas Comunes

### Error: "ECONNREFUSED" en PostgreSQL
```bash
# Verifica que PostgreSQL esté corriendo
sudo systemctl status postgresql      # Linux
brew services list | grep postgresql  # Mac
```

### Error: "ECONNREFUSED" en MongoDB
```bash
# Verifica que MongoDB esté corriendo
sudo systemctl status mongodb         # Linux
brew services list | grep mongodb     # Mac
```

### Error: "relation does not exist"
```bash
# Las tablas no fueron creadas, ejecuta primero
npm run schema
```

### Error: "collection is empty"
```bash
# No hay datos en MongoDB, ejecuta la migración completa
npm run setup
```

---

## 👨‍💻 Tecnologías Usadas

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Node.js | v18+ | Entorno de ejecución |
| Express | v5 | Framework web |
| PostgreSQL | v14+ | Base de datos relacional |
| MongoDB | v6+ | Base de datos documental |
| Mongoose | v9 | ODM para MongoDB |
| node-postgres (pg) | v8 | Driver para PostgreSQL |
| csv-parse | v6 | Lectura de archivos CSV |
| dotenv | v17 | Gestión de variables de entorno |
| cross-env | v10 | Variables de entorno multiplataforma |
| nodemon | v3 | Reinicio automático en desarrollo |