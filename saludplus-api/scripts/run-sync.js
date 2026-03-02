import { connectMongo, disconnectMongo } from '../src/config/mongodb.js';
import { syncToMongo }                   from '../src/services/syncService.js';

const run = async () => {
  try {
    await connectMongo();
    await syncToMongo();
  } catch (error) {
    console.error('💥 Error en sincronización:', error.message);
    process.exit(1);
  } finally {
    await disconnectMongo();
    process.exit(0);
  }
};

run();