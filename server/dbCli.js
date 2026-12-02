import {
  checkpointDatabase,
  cleanDatabase,
  db,
  dbPath,
  getDatabaseStats,
  initSchema,
} from './db.js';

const cmd = process.argv[2] || 'stats';

try {
  switch (cmd) {
    case 'init':
      initSchema();
      checkpointDatabase();
      console.log('Initialized database schema at:', dbPath);
      console.table(getDatabaseStats());
      break;

    case 'clean':
      cleanDatabase();
      console.log('Cleaned all tables and recreated empty schema.');
      console.table(getDatabaseStats());
      break;

    case 'stats':
      initSchema();
      console.log('Database path:', dbPath);
      console.table(getDatabaseStats());
      break;

    default:
      console.error(`Unknown command "${cmd}". Use: init | clean | stats`);
      process.exitCode = 1;
  }
} finally {
  db.close();
}
