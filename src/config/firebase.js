const admin = require('firebase-admin');
const env = require('./env');
const { AppError } = require('../utils/errors');

function buildCredential() {
  if (env.firebase.clientEmail && env.firebase.privateKey) {
    return admin.credential.cert({
      projectId: env.firebase.projectId,
      clientEmail: env.firebase.clientEmail,
      privateKey: env.firebase.privateKey.replace(/\\n/g, '\n'),
    });
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return admin.credential.applicationDefault();
  }

  throw new AppError(
    503,
    'FIREBASE_NOT_CONFIGURED',
    'Firebase Admin no esta configurado para autenticar usuarios mobile.'
  );
}

function getFirebaseAdmin() {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: buildCredential(),
      projectId: env.firebase.projectId || undefined,
    });
  }

  return admin;
}

function getFirebaseAuth() {
  return getFirebaseAdmin().auth();
}

module.exports = { getFirebaseAdmin, getFirebaseAuth };
