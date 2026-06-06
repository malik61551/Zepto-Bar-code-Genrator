import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "pdfeditor-malik-app",
  appId: "1:883638674733:web:559345a31f934ce8bb9fa4",
  storageBucket: "pdfeditor-malik-app.firebasestorage.app",
  apiKey: "AIzaSyDBaOKoTCv74fBkrBRUC9At5_P61JifKRE",
  authDomain: "pdfeditor-malik-app-9d2a8.firebaseapp.com",
  messagingSenderId: "883638674733",
  measurementId: "G-VB7XWWG3HT"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
