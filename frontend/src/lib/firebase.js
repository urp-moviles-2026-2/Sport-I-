import { getApp, getApps, initializeApp } from 'firebase/app';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Inicialización diferida: un .env incompleto no rompe las pantallas del LAB-06.
export let app;
export function obtenerApp() {
  if (app) return app;
  if (Object.values(config).some((valor) => !valor || valor.startsWith('TU_'))) {
    throw new Error('Falta configurar Firebase AI Logic en frontend/.env');
  }
  app = getApps().some((item) => item.name === '[DEFAULT]') ? getApp() : initializeApp(config);
  return app;
}
