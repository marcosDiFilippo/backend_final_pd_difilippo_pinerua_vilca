require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
}

const accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    database: required('DB_NAME'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: 'Z',
    dateStrings: true,
  },
  jwt: {
    secret: required('JWT_ACCESS_TOKEN_SECRET'),
    accessTtlSeconds,
    issuer: process.env.JWT_ISSUER || 'patasana-web',
    audience: process.env.JWT_AUDIENCE || 'patasana-api',
  },
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  clinic: {
    timezone: process.env.CLINIC_TIMEZONE || 'America/Argentina/Buenos_Aires',
    defaultConsultationAmount: Number(
      process.env.DEFAULT_CONSULTATION_AMOUNT || 10000
    ),
  },
  cookie: {
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    accessName: 'access_token',
    csrfName: 'csrf_token',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: process.env.FIREBASE_PRIVATE_KEY || '',
  },
};
