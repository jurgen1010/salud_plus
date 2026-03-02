import app                from './app.js';
import { env } from './config/env.js';
import { testConnection } from './config/postgres.js';
import { initSchema }     from './config/initSchema.js';
import { runMigration }   from './services/migrationService.js';
import { connectMongo, disconnectMongo } from './config/mongodb.js';


const PORT = env.port;

const startServer = async () => {
  try {
    console.log('═'.repeat(50));
    console.log('🔧 Iniciando servicios...');
    console.log('═'.repeat(50));

    // ── PASO 1: PostgreSQL ──
    console.log('\n📦 [1/3] Conectando a PostgreSQL...');
    await testConnection();

    // ── PASO 2: Schema ──
    console.log('\n📋 [2/3] Verificando schema PostgreSQL...');
    await initSchema();

    // ── PASO 3: MongoDB ──
    console.log('\n🍃 [3/3] Conectando a MongoDB...');
    await connectMongo();

    // ── Servidor listo ──
    app.listen(PORT, () => {
      console.log('\n' + '═'.repeat(50));
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
      console.log('─'.repeat(50));
      console.log('📋 Endpoints PostgreSQL:');
      console.log(`   GET  /api/patients`);
      console.log(`   GET  /api/patients/:id`);
      console.log(`   GET  /api/doctors`);
      console.log(`   GET  /api/doctors/:id`);
      console.log(`   GET  /api/appointments`);
      console.log(`   GET  /api/appointments/:appointmentId`);
      console.log(`   GET  /api/reports/billing`);
      console.log(`   GET  /api/reports/by-doctor`);
      console.log(`   GET  /api/reports/by-insurance`);
      console.log('─'.repeat(50));
      console.log('📋 Endpoints MongoDB:');
      console.log(`   GET   /api/clinical-records`);
      console.log(`   GET   /api/clinical-records/:email`);
      console.log(`   GET   /api/clinical-records/:email/specialty/:specialty`);
      console.log(`   GET   /api/clinical-records/appointment/:appointmentId`);
      console.log('─'.repeat(50));
      console.log(`   GET  /health`);
      console.log('═'.repeat(50));
    });
  } catch (error) {
    console.error('💥 Error al iniciar el servidor:', error.message);
    process.exit(1);
  }
};

// Cierra conexiones cuando el servidor se apaga
process.on('SIGINT', async () => {
  console.log('\n🔌 Cerrando conexiones...');
  await disconnectMongo();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔌 Cerrando conexiones...');
  await disconnectMongo();
  process.exit(0);
});

startServer();