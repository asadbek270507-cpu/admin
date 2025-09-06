// firebase.js (root) — fill with your real config
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB9ThIDs4hNy_IUTHmIwGPYjhbS-rbmGYM",
  authDomain: "cambridge-school-e4a8f.firebaseapp.com",
  databaseURL: "https://cambridge-school-e4a8f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cambridge-school-e4a8f",
  storageBucket: "cambridge-school-e4a8f.firebasestorage.app",
  messagingSenderId: "586644599616",
  appId: "1:586644599616:web:ef120c3f3448ca65a180a5",
  measurementId: "G-L6QFTR85TC"
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const firestore = getFirestore(app);
