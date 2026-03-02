import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { pool } from './postgres.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Lee el archivo schema.sql y lo ejecuta en PostgreSQL.
 * Es idempotente: puede ejecutarse múltiples veces sin errores.
 */
const initSchema = async () => {
  const schemaPath = join(__dirname, 'schema.sql');

  if (!fs.existsSync(schemaPath)) {
    console.error('❌ No se encontró el archivo schema.sql en', schemaPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(schemaPath, 'utf8');
  const client = await pool.connect();

  try {
    console.log('🏗️  Inicializando schema de base de datos...');
    await client.query(sql);
    console.log('✅ Schema creado/verificado exitosamente');
  } catch (error) {
    console.error('❌ Error al crear el schema:', error.message);
    throw error;
  } finally {
    client.release();
  }
};

export { initSchema };