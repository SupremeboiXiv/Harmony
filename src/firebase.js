import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
 apiKey: "AIzaSyC_qLAuBQFSsRvKqvYgb4AOMGwWnRiTHl8",
  authDomain: "harmony-5fd70.firebaseapp.com",
  projectId: "harmony-5fd70",
  storageBucket: "harmony-5fd70.firebasestorage.app",
  messagingSenderId: "953817124048",
  appId: "1:953817124048:web:baccfa5d7e4c11fc2122d5",
  measurementId: "G-JRKC45SGG9"
};

export const firebaseReady = Object.values(firebaseConfig).every(Boolean);
export const firebaseApiKey = firebaseConfig.apiKey;
export const firebaseProjectId = firebaseConfig.projectId;
const app = firebaseReady ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;

export const auth = app ? getAuth(app) : null;
