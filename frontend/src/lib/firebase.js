import {
  initializeApp,
  getApp,
  getApps,
} from 'firebase/app';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export function obtenerApp() {
  const configuracionCompleta = Object.values(
    firebaseConfig
  ).every(
    valor => typeof valor === 'string' && valor.trim()
  );

  if (!configuracionCompleta) {
    throw new Error(
      'Falta configurar Firebase AI Logic en .env'
    );
  }

  return getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig);
}