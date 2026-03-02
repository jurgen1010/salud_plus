import { runMigration } from '../src/services/migrationService.js';

runMigration()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));