import mongoose from 'mongoose';
import { env } from './env.js';

const MONGO_URI = env.mongoUri;

// Eventos de conexión
mongoose.connection.on('connected', () => {
  console.log('🟢 MongoDB conectado exitosamente');
});

mongoose.connection.on('error', (err) => {
  console.error('🔴 Error en MongoDB:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('🟡 MongoDB desconectado');
});

/**
 * Conecta a MongoDB usando Mongoose.
 * Reintenta automáticamente si falla.
 */
const connectMongo = async () => {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // timeout si no conecta en 5s
    });
  } catch (error) {
    console.error('❌ No se pudo conectar a MongoDB:', error.message);
    process.exit(1);
  }
};

/**
 * Cierra la conexión a MongoDB limpiamente.
 */
const disconnectMongo = async () => {
  await mongoose.disconnect();
  console.log('🔌 MongoDB desconectado correctamente');
};

export { connectMongo, disconnectMongo };