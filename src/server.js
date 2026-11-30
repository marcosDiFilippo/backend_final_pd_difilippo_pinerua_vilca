const app = require('./app');
const env = require('./config/env');
const pool = require('./config/db');

const server = app.listen(env.port, () => {
  console.log(`API PataSana en http://localhost:${env.port}/api`);
});

async function shutdown(signal) {
  console.log(`${signal} recibido. Cerrando servidor.`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
