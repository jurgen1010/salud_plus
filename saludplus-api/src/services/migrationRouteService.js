import { runMigration } from './migrationService.js';
import { syncToMongo }  from './syncService.js';

/**
 * Ejecuta el proceso completo de migración:
 * 1. CSV → PostgreSQL
 * 2. PostgreSQL → MongoDB
 */
const runFullMigration = async () => {
  const result = {
    postgres: null,
    mongo:    null,
    success:  false,
  };

  // ── PASO 1: CSV → PostgreSQL ──
  console.log('\n📦 [1/2] Migrando CSV → PostgreSQL...');
  result.postgres = await runMigration();
  console.log('✅ PostgreSQL migrado correctamente');

  // ── PASO 2: PostgreSQL → MongoDB ──
  console.log('\n🍃 [2/2] Sincronizando PostgreSQL → MongoDB...');
  result.mongo = await syncToMongo();
  console.log('✅ MongoDB sincronizado correctamente');

  result.success = true;
  return result;
};

export { runFullMigration };